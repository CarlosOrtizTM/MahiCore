"use client";

import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";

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
  return 5.5;
}

function Bastidor({ unidades, oscuro }: { unidades: number; oscuro: boolean }) {
  const marco = oscuro ? "#454856" : "#15161A";
  const hueco = oscuro ? "#2A2C36" : "#D9DBE3";
  const poste = [
    [-ANCHO / 2 - 0.25, PROF / 2],
    [ANCHO / 2 + 0.25, PROF / 2],
    [-ANCHO / 2 - 0.25, -PROF / 2],
    [ANCHO / 2 + 0.25, -PROF / 2],
  ];
  return (
    <group>
      {poste.map(([x, z], i) => (
        <mesh key={i} position={[x, unidades / 2, z]}>
          <boxGeometry args={[0.5, unidades + 1, 0.5]} />
          <meshStandardMaterial color={marco} />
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
        <mesh key={i} position={[0, i + 0.5, -PROF / 2 + 0.05]}>
          <boxGeometry args={[ANCHO, 0.94, 0.05]} />
          <meshStandardMaterial color={hueco} />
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

  return (
    <group position={[0, y, z]}>
      <mesh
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
        <boxGeometry args={[ANCHO - 0.4, e.alturaU - 0.12, prof]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={seleccionado ? 0.6 : hover ? 0.35 : 0}
        />
      </mesh>
      <Html position={[0, 0, prof / 2 + 0.1]} center distanceFactor={16} style={{ pointerEvents: "none" }}>
        <div className="whitespace-nowrap text-[11px] font-semibold" style={{ color: TEXTO_ESTADO[e.estado] ?? "#FFFFFF" }}>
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
  return (
    <Canvas
      camera={{ position: [20, unidades * 0.6, 32], fov: 40 }}
      onPointerMissed={() => onSelect(null)}
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[12, unidades + 10, 22]} intensity={1.2} />
      <gridHelper args={[70, 35, oscuro ? "#3a3d4a" : "#c9c9d1", oscuro ? "#2b2d38" : "#e3e3ea"]} />
      <Bastidor unidades={unidades} oscuro={oscuro} />
      {equipos.map((e) => (
        <Equipo3D key={e.id} e={e} seleccionado={e.id === seleccionId} onSelect={onSelect} />
      ))}
      <OrbitControls
        target={[0, unidades / 2, 0]}
        minDistance={15}
        maxDistance={90}
        maxPolarAngle={Math.PI / 2 - 0.02}
        enablePan
      />
    </Canvas>
  );
}
