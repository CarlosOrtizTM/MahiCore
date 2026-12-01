"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import ModeloEquipo, { semilla } from "./modelos-equipo";

export type EquipoRack = {
  id: string;
  nombre: string;
  tipo: string;
  estado: string;
  uInicio: number;
  alturaU: number;
  direccionIp: string | null;
  marca: string | null;
  modelo: string | null;
};

export const TEXTO_ESTADO: Record<string, string> = {
  activo: "#FFFFFF",
  mantenimiento: "#15161A",
  baja: "#FFFFFF",
};

export const COLOR_ESTADO: Record<string, string> = {
  activo: "#2F5AFE",
  mantenimiento: "#EAB308",
  baja: "#E11D48",
};

// Unidades de la escena: 1 U = 1 unidad de alto.
const ANCHO = 10.8; // ancho útil de un rack de 19"
const PROF = 8;

function profundidad(tipo: string) {
  if (tipo === "servidor") return 7.5;
  if (tipo === "patch_panel") return 1.5;
  if (tipo === "camara" || tipo === "access_point") return 2;
  if (tipo === "firewall" || tipo === "router") return 5;
  return 5.5;
}

const FOV = 40;

/**
 * Cámara que deja el rack completo a la vista (alto = unidades + margen) y devuelve
 * la posición inicial y la distancia máxima de zoom. 1 U = 1 unidad de la escena.
 */
function encuadrarRack(unidades: number) {
  const alto = unidades + 6;
  const distancia = (alto / 2 / Math.tan((FOV * Math.PI) / 360)) * 1.12;
  const centroY = unidades / 2;
  const dir = [20, 4, 32];
  const norma = Math.hypot(dir[0], dir[1], dir[2]);
  const posicion: [number, number, number] = [
    (dir[0] / norma) * distancia,
    centroY + (dir[1] / norma) * distancia,
    (dir[2] / norma) * distancia,
  ];
  return { posicion, maxDistancia: Math.max(90, distancia * 1.6) };
}

/**
 * Mide cuánto tarda en dibujarse el primer cuadro 3D desde que se abre la vista 3D
 * (indicador de la propuesta: < 3 s). La marca de inicio la pone rack-viewer cada vez
 * que se muestra la vista 3D, así la medida es la misma al volver desde la vista 2D.
 */
function MedidorRender() {
  const hecho = useRef(false);
  useFrame(() => {
    if (hecho.current) return;
    hecho.current = true;
    const marca = performance.getEntriesByName("mahicore-rack-inicio").at(-1);
    if (marca) {
      console.info(`[MahiCore] Vista 3D lista (primer fotograma) en ${Math.round(performance.now() - marca.startTime)} ms`);
    }
  });
  return null;
}

/** Iluminación de estudio generada en el navegador (sin descargar nada). */
function Entorno({ oscuro }: { oscuro: boolean }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = oscuro ? 0.55 : 0.8;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, oscuro]);
  return null;
}

function Bastidor({ unidades, oscuro }: { unidades: number; oscuro: boolean }) {
  const marco = oscuro ? "#3a3d49" : "#1c1e24";
  const hueco = oscuro ? "#1d1f27" : "#c4c7d1";
  const poste = [
    [-ANCHO / 2 - 0.25, PROF / 2],
    [ANCHO / 2 + 0.25, PROF / 2],
    [-ANCHO / 2 - 0.25, -PROF / 2],
    [ANCHO / 2 + 0.25, -PROF / 2],
  ];
  return (
    <group>
      {poste.map(([x, z], i) => (
        <mesh key={i} position={[x, unidades / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[0.5, unidades + 1, 0.5]} />
          <meshStandardMaterial color={marco} metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {[-0.5, unidades + 0.5].map((y, i) => (
        <mesh key={i} position={[0, y, 0]}>
          <boxGeometry args={[ANCHO + 1.2, 0.5, PROF + 0.5]} />
          <meshStandardMaterial color={marco} />
        </mesh>
      ))}
      {/* guías de cada unidad U libre (frente del rack) */}
      {Array.from({ length: unidades }, (_, i) => (
        <mesh key={i} position={[0, i + 0.5, -PROF / 2 + 0.05]} receiveShadow>
          <boxGeometry args={[ANCHO, 0.94, 0.05]} />
          <meshStandardMaterial color={hueco} metalness={0.2} roughness={0.8} />
        </mesh>
      ))}
      {/* numeración de unidades */}
      {Array.from({ length: Math.floor(unidades / 5) + 1 }, (_, i) => i * 5).filter((u) => u >= 1).map((u) => (
        <Html key={u} position={[-ANCHO / 2 - 1.3, u - 0.5, PROF / 2]} center distanceFactor={16} style={{ pointerEvents: "none" }}>
          <div className="text-[10px] font-medium tabular-nums" style={{ color: oscuro ? "#8b90a0" : "#6b7080" }}>{u}U</div>
        </Html>
      ))}
      {/* base */}
      {[-1, 1].flatMap((a) => [-1, 1].map((b) => [a, b])).map(([a, b], i) => (
        <mesh key={i} position={[a * (ANCHO / 2 + 0.25), -0.85, b * (PROF / 2)]} castShadow>
          <cylinderGeometry args={[0.28, 0.34, 0.3, 16]} />
          <meshStandardMaterial color={marco} metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function Equipo3D({
  e,
  seleccionado,
  onSelect,
}: {
  e: EquipoRack;
  seleccionado: boolean;
  onSelect: (id: string) => void;
}) {
  const [hover, setHover] = useState(false);
  const prof = profundidad(e.tipo);
  const y = e.uInicio - 1 + e.alturaU / 2;
  const z = PROF / 2 - prof / 2;
  const color = COLOR_ESTADO[e.estado] ?? "#888888";
  const semi = useMemo(() => semilla(e.id), [e.id]);
  const resaltado = seleccionado || hover;
  const alto = e.alturaU - 0.12;

  return (
    <group
      position={[0, y, z]}
      onClick={(ev) => {
        ev.stopPropagation();
        onSelect(e.id);
      }}
      onPointerOver={(ev) => {
        ev.stopPropagation();
        setHover(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = "auto";
      }}
    >
      <ModeloEquipo
        tipo={e.tipo}
        alturaU={e.alturaU}
        prof={prof}
        estado={e.estado}
        seed={semi}
        colorEstado={color}
        resaltado={resaltado}
      />

      {/* contorno de selección / hover */}
      {resaltado && (
        <mesh raycast={() => null}>
          <boxGeometry args={[ANCHO - 0.1, alto + 0.08, prof + 0.08]} />
          <meshBasicMaterial color="#2F5AFE" transparent opacity={seleccionado ? 0.3 : 0.18} depthWrite={false} />
        </mesh>
      )}

      {/* etiqueta junto al rack */}
      <Html position={[ANCHO / 2 + 1.1, 0, prof / 2]} distanceFactor={16} style={{ pointerEvents: "none" }}>
        <div
          className="-translate-y-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-md"
          style={{ background: color, color: TEXTO_ESTADO[e.estado] ?? "#FFFFFF" }}
        >
          {e.nombre}
        </div>
      </Html>
    </group>
  );
}

export default function RackScene({
  unidades,
  equipos,
  seleccionId,
  onSelect,
  oscuro,
}: {
  oscuro: boolean;
  unidades: number;
  equipos: EquipoRack[];
  seleccionId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const encuadre = encuadrarRack(unidades);
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: encuadre.posicion, fov: FOV, near: 0.5, far: 600 }}
      onPointerMissed={() => onSelect(null)}
    >
      <MedidorRender />
      <Entorno oscuro={oscuro} />
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[14, unidades + 12, 26]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={unidades + 20}
        shadow-camera-bottom={-10}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-18, unidades * 0.5, 14]} intensity={0.45} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.02, 0]} receiveShadow>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial color={oscuro ? "#15161A" : "#e4e6ec"} roughness={0.95} metalness={0} />
      </mesh>
      <gridHelper args={[70, 35, oscuro ? "#2f3240" : "#c9c9d1", oscuro ? "#23252f" : "#d6d8df"]} position={[0, -1.0, 0]} />
      <Bastidor unidades={unidades} oscuro={oscuro} />
      {equipos.map((e) => (
        <Equipo3D key={e.id} e={e} seleccionado={e.id === seleccionId} onSelect={onSelect} />
      ))}
      <OrbitControls
        target={[0, unidades / 2, 0]}
        minDistance={15}
        maxDistance={encuadre.maxDistancia}
        maxPolarAngle={Math.PI / 2 - 0.02}
        enablePan
      />
    </Canvas>
  );
}
