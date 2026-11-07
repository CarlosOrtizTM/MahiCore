"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Object3D, type InstancedMesh } from "three";

/*
 * Modelos 3D procedurales de equipos de red (sin archivos externos).
 * Escala: 1 U = 1 unidad de alto. El frente del equipo mira hacia +z.
 * Cada modelo se arma con piezas simples: chasis, placa frontal, orejas de rack,
 * puertos RJ45/SFP, rejillas de ventilación, LEDs y detalles propios del tipo.
 */

type V3 = [number, number, number];
export type PropsModelo = {
  tipo: string;
  alturaU: number;
  prof: number;
  estado: string;
  seed: number;
  colorEstado: string;
  resaltado: boolean;
};

const W = 9.6; // ancho del cuerpo (los racks son de 19")

function hash(seed: number, i: number) {
  let h = (seed ^ (i * 2654435761)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) % 1000;
}

export function semilla(texto: string) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return h >>> 0;
}

function colorLed(estado: string, seed: number, i: number) {
  const r = hash(seed, i);
  if (estado === "activo") return r < 720 ? "#22E55E" : "#0d2a16";
  if (estado === "mantenimiento") return r < 350 ? "#FFB020" : "#2e2209";
  return "#1b1215"; // de baja: apagado
}

/* ---------- Piezas ---------- */

function Caja({
  s,
  p,
  c,
  m = 0.35,
  r = 0.55,
  sombra = false,
}: {
  s: V3;
  p: V3;
  c: string;
  m?: number;
  r?: number;
  sombra?: boolean;
}) {
  return (
    <mesh position={p} castShadow={sombra} receiveShadow={sombra}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} metalness={m} roughness={r} />
    </mesh>
  );
}

function Led({ p, c, s = 0.07 }: { p: V3; c: string; s?: number }) {
  return (
    <mesh position={p}>
      <boxGeometry args={[s, s, 0.03]} />
      <meshBasicMaterial color={c} toneMapped={false} />
    </mesh>
  );
}

/** Muchas cajas iguales en un solo dibujo (puertos, bahías, leds). */
function Instancias({
  items,
  s,
  base = "#ffffff",
  basico = false,
  m = 0.4,
  r = 0.5,
}: {
  items: { p: V3; c?: string }[];
  s: V3;
  base?: string;
  basico?: boolean;
  m?: number;
  r?: number;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    const col = new Color();
    items.forEach((it, i) => {
      o.position.set(it.p[0], it.p[1], it.p[2]);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, col.set(it.c ?? base));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items, base]);

  if (items.length === 0) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} key={items.length}>
      <boxGeometry args={s} />
      {basico ? (
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      ) : (
        <meshStandardMaterial color="#ffffff" metalness={m} roughness={r} />
      )}
    </instancedMesh>
  );
}

/** Rejilla de puertos RJ45 (carcasa metálica + hueco oscuro + led) */
function Puertos({
  columnas,
  filas,
  x0,
  x1,
  yCentro,
  alto,
  z,
  estado,
  seed,
  desde = 0,
  w = 0.24,
  h = 0.2,
  carcasa = "#8d93a3",
}: {
  columnas: number;
  filas: number;
  x0: number;
  x1: number;
  yCentro: number;
  alto: number;
  z: number;
  estado: string;
  seed: number;
  desde?: number;
  w?: number;
  h?: number;
  carcasa?: string;
}) {
  const { carcasas, huecos, leds } = useMemo(() => {
    const carcasas: { p: V3 }[] = [];
    const huecos: { p: V3 }[] = [];
    const leds: { p: V3; c: string }[] = [];
    const pasoX = columnas > 1 ? (x1 - x0) / (columnas - 1) : 0;
    const pasoY = alto / filas;
    for (let f = 0; f < filas; f++) {
      const y = yCentro + (f - (filas - 1) / 2) * pasoY;
      for (let c = 0; c < columnas; c++) {
        const x = x0 + c * pasoX;
        carcasas.push({ p: [x, y, z] });
        huecos.push({ p: [x, y - 0.005, z + 0.02] });
        leds.push({ p: [x - w / 2 + 0.05, y + h / 2 + 0.05, z + 0.02], c: colorLed(estado, seed, desde + f * columnas + c) });
        leds.push({ p: [x + w / 2 - 0.05, y + h / 2 + 0.05, z + 0.02], c: colorLed(estado, seed, desde + 997 + f * columnas + c) });
      }
    }
    return { carcasas, huecos, leds };
  }, [columnas, filas, x0, x1, yCentro, alto, z, estado, seed, desde, w, h]);

  return (
    <>
      <Instancias items={carcasas} s={[w + 0.07, h + 0.07, 0.05]} base={carcasa} m={0.7} r={0.35} />
      <Instancias items={huecos} s={[w, h, 0.05]} base="#06070a" m={0} r={0.9} />
      <Instancias items={leds} s={[0.045, 0.04, 0.03]} basico />
    </>
  );
}

function Sfp({ p, estado, seed }: { p: V3; estado: string; seed: number }) {
  return (
    <group position={p}>
      <Caja s={[0.36, 0.17, 0.06]} p={[0, 0, 0]} c="#b9bdc9" m={0.85} r={0.3} />
      <Caja s={[0.28, 0.09, 0.07]} p={[0, 0, 0.01]} c="#07080b" m={0} r={0.9} />
      <Led p={[0.13, 0.12, 0.02]} c={colorLed(estado, seed, 500 + Math.round(p[0] * 10))} s={0.05} />
    </group>
  );
}

function Rejilla({
  x0,
  x1,
  y,
  alto,
  z,
  paso = 0.14,
  c = "#050608",
}: {
  x0: number;
  x1: number;
  y: number;
  alto: number;
  z: number;
  paso?: number;
  c?: string;
}) {
  const items = useMemo(() => {
    const n = Math.max(1, Math.floor((x1 - x0) / paso));
    return Array.from({ length: n + 1 }, (_, i) => ({ p: [x0 + i * paso, y, z] as V3 }));
  }, [x0, x1, y, z, paso]);
  return <Instancias items={items} s={[0.05, alto, 0.03]} base={c} m={0} r={0.9} />;
}

/** Chasis común: cuerpo, placa frontal, orejas de rack con tornillos y tira de estado. */
function Chasis({
  H,
  prof,
  cuerpo,
  placa,
  colorEstado,
  resaltado,
}: {
  H: number;
  prof: number;
  cuerpo: string;
  placa: string;
  colorEstado: string;
  resaltado: boolean;
}) {
  const F = prof / 2;
  const tornillos = H > 1.5 ? [H / 2 - 0.28, -(H / 2 - 0.28)] : [0];
  return (
    <>
      <Caja s={[W, H, prof - 0.15]} p={[0, 0, -0.075]} c={cuerpo} m={0.5} r={0.5} sombra />
      <Caja s={[W, H, 0.15]} p={[0, 0, F - 0.075]} c={placa} m={0.45} r={0.42} sombra />
      {[-1, 1].map((lado) => (
        <group key={lado}>
          <Caja s={[0.42, H, 0.12]} p={[lado * 5.01, 0, F - 0.06]} c="#a4a9b6" m={0.85} r={0.3} sombra />
          {tornillos.map((y, i) => (
            <Caja key={i} s={[0.14, 0.14, 0.02]} p={[lado * 5.03, y, F + 0.005]} c="#2a2c33" m={0.5} r={0.6} />
          ))}
        </group>
      ))}
      {/* tira de estado en el borde superior */}
      <mesh position={[0, H / 2 - 0.03, F - 0.06]}>
        <boxGeometry args={[W, 0.06, 0.16]} />
        <meshStandardMaterial
          color={colorEstado}
          emissive={colorEstado}
          emissiveIntensity={resaltado ? 1.2 : 0.55}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}

/* ---------- Modelos por tipo ---------- */

function Switch({ H, prof, estado, seed, alturaU, colorEstado, resaltado }: Base) {
  const F = prof / 2;
  const columnas = alturaU >= 2 ? 24 : 12;
  const filas = Math.min(4, alturaU * 2);
  return (
    <>
      <Chasis H={H} prof={prof} cuerpo="#23262d" placa="#2f333c" colorEstado={colorEstado} resaltado={resaltado} />
      <Caja s={[1.15, 0.2, 0.02]} p={[-3.95, H * 0.22, F + 0.005]} c="#cfd2dc" m={0.1} r={0.8} />
      <Caja s={[0.26, 0.18, 0.05]} p={[-3.95, -H * 0.12, F + 0.025]} c="#8d93a3" m={0.7} r={0.35} />
      <Led p={[-4.35, -H * 0.3, F + 0.02]} c={estado === "baja" ? "#1b1215" : "#22E55E"} />
      <Led p={[-4.15, -H * 0.3, F + 0.02]} c={estado === "mantenimiento" ? "#FFB020" : estado === "baja" ? "#1b1215" : "#22E55E"} />
      <Puertos
        columnas={columnas}
        filas={filas}
        x0={-2.9}
        x1={columnas === 24 ? 2.9 : 2.7}
        yCentro={-0.02}
        alto={H - 0.28}
        z={F + 0.02}
        estado={estado}
        seed={seed}
      />
      {[0, 1, 2, 3].map((i) => (
        <Sfp key={i} p={[3.75 + (i % 2) * 0.55, (i < 2 ? 1 : -1) * Math.min(0.17, H * 0.2), F + 0.03]} estado={estado} seed={seed} />
      ))}
    </>
  );
}

function Router({ H, prof, estado, seed, colorEstado, resaltado }: Base) {
  const F = prof / 2;
  return (
    <>
      <Chasis H={H} prof={prof} cuerpo="#2d313b" placa="#3b4050" colorEstado={colorEstado} resaltado={resaltado} />
      <mesh position={[-3.7, 0.12 * H, F + 0.01]}>
        <boxGeometry args={[1.7, 0.05, 0.02]} />
        <meshBasicMaterial color="#2F5AFE" toneMapped={false} />
      </mesh>
      <Caja s={[1.1, 0.16, 0.02]} p={[-3.7, -0.1 * H, F + 0.005]} c="#d3d6e0" m={0.1} r={0.8} />
      <mesh position={[-4.35, -H * 0.3, F + 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.08, 20]} />
        <meshStandardMaterial color="#14161b" metalness={0.8} roughness={0.3} />
      </mesh>
      <Led p={[-4.0, -H * 0.3, F + 0.02]} c={estado === "baja" ? "#1b1215" : "#22E55E"} />
      <Puertos columnas={4} filas={2} x0={-1.9} x1={0.5} yCentro={-0.02} alto={H - 0.3} z={F + 0.02} estado={estado} seed={seed} />
      {[0, 1].map((i) => (
        <Sfp key={i} p={[1.6 + i * 0.55, 0, F + 0.03]} estado={estado} seed={seed} />
      ))}
      {[0, 1].map((i) => (
        <Caja key={i} s={[0.3, 0.12, 0.05]} p={[3.1 + i * 0.45, 0.1, F + 0.025]} c="#9aa0ae" m={0.8} r={0.35} />
      ))}
      <Caja s={[0.26, 0.17, 0.05]} p={[4.0, -0.04, F + 0.025]} c="#5d8ee6" m={0.6} r={0.4} />
      <Rejilla x0={2.9} x1={4.4} y={-H * 0.28} alto={0.1} z={F + 0.015} paso={0.12} />
    </>
  );
}

function Firewall({ H, prof, estado, seed, colorEstado, resaltado }: Base) {
  const F = prof / 2;
  return (
    <>
      <Chasis H={H} prof={prof} cuerpo="#15171c" placa="#1c1e25" colorEstado={colorEstado} resaltado={resaltado} />
      <Rejilla x0={-4.4} x1={-1.1} y={0} alto={H - 0.32} z={F + 0.015} paso={0.13} />
      <Caja s={[1.25, 0.34, 0.03]} p={[-0.3, 0.03, F + 0.015]} c="#050810" m={0.2} r={0.2} />
      <mesh position={[-0.3, 0.03, F + 0.035]}>
        <boxGeometry args={[1.1, 0.24, 0.01]} />
        <meshBasicMaterial color={estado === "baja" ? "#10141f" : "#1d4fd8"} toneMapped={false} />
      </mesh>
      <Puertos columnas={3} filas={2} x0={0.8} x1={1.8} yCentro={-0.02} alto={H - 0.3} z={F + 0.02} estado={estado} seed={seed} desde={40} />
      {[0, 1].map((i) => (
        <Sfp key={i} p={[2.75 + i * 0.5, 0.0, F + 0.03]} estado={estado} seed={seed} />
      ))}
      <Caja s={[0.3, 0.12, 0.05]} p={[3.8, 0.1, F + 0.025]} c="#9aa0ae" m={0.8} r={0.35} />
      <Caja s={[0.26, 0.17, 0.05]} p={[4.2, -0.05, F + 0.025]} c="#5d8ee6" m={0.6} r={0.4} />
      <Led p={[-4.45, -H * 0.3, F + 0.02]} c={estado === "baja" ? "#1b1215" : "#22E55E"} />
    </>
  );
}

function Servidor({ H, prof, estado, seed, alturaU, colorEstado, resaltado }: Base) {
  const F = prof / 2;
  const filas = alturaU >= 4 ? 4 : alturaU >= 3 ? 3 : alturaU >= 2 ? 2 : 1;
  const columnas = 8;
  const x0 = -3.0;
  const x1 = 4.35;
  const paso = (x1 - x0) / (columnas - 1);
  const altoBahia = ((H - 0.34) / filas) * 0.86;
  const { bahias, asas, leds } = useMemo(() => {
    const bahias: { p: V3 }[] = [];
    const asas: { p: V3 }[] = [];
    const leds: { p: V3; c: string }[] = [];
    const pasoY = (H - 0.34) / filas;
    for (let f = 0; f < filas; f++) {
      const y = (f - (filas - 1) / 2) * pasoY;
      for (let c = 0; c < columnas; c++) {
        const x = x0 + c * paso;
        bahias.push({ p: [x, y, F + 0.02] });
        asas.push({ p: [x, y - altoBahia * 0.28, F + 0.045] });
        const i = f * columnas + c;
        leds.push({ p: [x - paso * 0.3, y + altoBahia * 0.3, F + 0.045], c: colorLed(estado, seed, i) });
        leds.push({ p: [x - paso * 0.18, y + altoBahia * 0.3, F + 0.045], c: colorLed(estado, seed, i + 311) });
      }
    }
    return { bahias, asas, leds };
  }, [H, filas, x0, paso, F, estado, seed, altoBahia]);

  return (
    <>
      <Chasis H={H} prof={prof} cuerpo="#101216" placa="#181a20" colorEstado={colorEstado} resaltado={resaltado} />
      <Instancias items={bahias} s={[paso * 0.9, altoBahia, 0.06]} base="#2b2e37" m={0.55} r={0.4} />
      <Instancias items={asas} s={[paso * 0.62, altoBahia * 0.18, 0.04]} base="#555a69" m={0.7} r={0.35} />
      <Instancias items={leds} s={[0.06, 0.06, 0.03]} basico />
      {/* panel de control izquierdo */}
      <mesh position={[-4.0, H * 0.12, F + 0.045]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.07, 24]} />
        <meshStandardMaterial color="#222530" metalness={0.8} roughness={0.25} />
      </mesh>
      <Led p={[-4.0, H * 0.12, F + 0.085]} c={estado === "baja" ? "#1b1215" : estado === "mantenimiento" ? "#FFB020" : "#22E55E"} s={0.09} />
      <Caja s={[0.34, 0.14, 0.05]} p={[-3.55, -H * 0.2, F + 0.025]} c="#8d93a3" m={0.8} r={0.3} />
      <Caja s={[0.34, 0.14, 0.05]} p={[-4.15, -H * 0.2, F + 0.025]} c="#8d93a3" m={0.8} r={0.3} />
      <Caja s={[0.9, 0.18, 0.02]} p={[-3.7, H * 0.32, F + 0.005]} c="#cfd2dc" m={0.1} r={0.8} />
    </>
  );
}

function PatchPanel({ H, prof, estado, seed, colorEstado, resaltado }: Base) {
  const F = prof / 2;
  const n = 24;
  const x0 = -4.15;
  const x1 = 4.15;
  const paso = (x1 - x0) / (n - 1);
  const numeros = useMemo(() => Array.from({ length: n }, (_, i) => ({ p: [x0 + i * paso, H * 0.3, F + 0.01] as V3 })), [H, F, paso]);
  const cables = useMemo(
    () => Array.from({ length: n }, (_, i) => i).filter((i) => hash(seed, i + 7) < 420 && estado !== "baja"),
    [seed, estado],
  );
  const colores = ["#2F5AFE", "#e5e7eb", "#2F5AFE", "#8d93a3"];
  return (
    <>
      <Chasis H={H} prof={prof} cuerpo="#1d1f25" placa="#262930" colorEstado={colorEstado} resaltado={resaltado} />
      <Instancias items={numeros} s={[0.14, 0.05, 0.02]} base="#d8dae3" m={0} r={0.9} />
      <Puertos columnas={n} filas={1} x0={x0} x1={x1} yCentro={-0.06} alto={H - 0.3} z={F + 0.02} estado="baja" seed={seed} w={0.24} h={0.22} carcasa="#c3c7d3" />
      {/* patch cords */}
      {cables.map((i, k) => (
        <mesh key={i} position={[x0 + i * paso, -0.06, F + 0.55]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 1.05, 10]} />
          <meshStandardMaterial color={colores[k % colores.length]} roughness={0.55} />
        </mesh>
      ))}
    </>
  );
}

function Camara({ H, prof, estado, colorEstado, resaltado }: Base) {
  const F = prof / 2;
  const r = Math.max(0.3, Math.min(H * 0.42, 0.7));
  return (
    <>
      <Chasis H={H} prof={prof} cuerpo="#1b1d23" placa="#23262d" colorEstado={colorEstado} resaltado={resaltado} />
      <mesh position={[0, 0, F + 0.09]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r * 1.1, r * 1.1, 0.18, 32]} />
        <meshStandardMaterial color="#eceef3" metalness={0.2} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, F + 0.17]} rotation={[Math.PI / 2, 0, 0]}>
        <sphereGeometry args={[r * 0.9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#0c0e13" metalness={0.9} roughness={0.12} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 0, F + 0.17 + r * 0.45]}>
        <sphereGeometry args={[r * 0.28, 20, 14]} />
        <meshStandardMaterial color="#050608" metalness={1} roughness={0.1} />
      </mesh>
      <Led p={[r * 1.35, H * 0.25, F + 0.02]} c={estado === "baja" ? "#1b1215" : "#ff3b30"} s={0.08} />
      <Caja s={[1.4, 0.16, 0.02]} p={[-3.6, 0, F + 0.005]} c="#cfd2dc" m={0.1} r={0.8} />
    </>
  );
}

function AccessPoint({ H, prof, estado, colorEstado, resaltado }: Base) {
  const F = prof / 2;
  const r = Math.max(0.32, Math.min(H * 0.44, 0.72));
  const anillo = estado === "baja" ? "#2a1a1f" : estado === "mantenimiento" ? "#FFB020" : "#3d8bff";
  return (
    <>
      <Chasis H={H} prof={prof} cuerpo="#1b1d23" placa="#23262d" colorEstado={colorEstado} resaltado={resaltado} />
      <mesh position={[0, 0, F + 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[r, r * 1.04, 0.24, 48]} />
        <meshStandardMaterial color="#f4f5f8" metalness={0.1} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, F + 0.245]}>
        <torusGeometry args={[r * 0.52, 0.03, 8, 40]} />
        <meshBasicMaterial color={anillo} toneMapped={false} />
      </mesh>
      <Caja s={[1.4, 0.16, 0.02]} p={[-3.6, 0, F + 0.005]} c="#cfd2dc" m={0.1} r={0.8} />
      <Caja s={[0.26, 0.17, 0.05]} p={[3.8, 0, F + 0.025]} c="#8d93a3" m={0.7} r={0.35} />
    </>
  );
}

function Otro({ H, prof, estado, colorEstado, resaltado }: Base) {
  const F = prof / 2;
  return (
    <>
      <Chasis H={H} prof={prof} cuerpo="#22252c" placa="#2a2d35" colorEstado={colorEstado} resaltado={resaltado} />
      <Rejilla x0={-2.8} x1={2.8} y={0} alto={Math.max(0.1, H - 0.4)} z={F + 0.015} paso={0.16} />
      <Caja s={[1.3, 0.2, 0.02]} p={[-3.9, 0, F + 0.005]} c="#cfd2dc" m={0.1} r={0.8} />
      <Led p={[3.9, 0, F + 0.02]} c={estado === "baja" ? "#1b1215" : "#22E55E"} s={0.09} />
    </>
  );
}

type Base = PropsModelo & { H: number };

export default function ModeloEquipo(props: PropsModelo) {
  const H = props.alturaU - 0.12;
  const p = { ...props, H };
  switch (props.tipo) {
    case "switch":
      return <Switch {...p} />;
    case "router":
      return <Router {...p} />;
    case "firewall":
      return <Firewall {...p} />;
    case "servidor":
      return <Servidor {...p} />;
    case "patch_panel":
      return <PatchPanel {...p} />;
    case "camara":
      return <Camara {...p} />;
    case "access_point":
      return <AccessPoint {...p} />;
    default:
      return <Otro {...p} />;
  }
}
