"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Modal, { BotonesModal } from "@/components/modal";
import { Pildora, btn, card, cx, fila, input, label, td, th } from "@/components/ui";

type Rol = "lector" | "editor" | "administrador";
type Destino = {
  enlaceId: string;
  medio: string;
  etiquetaCable: string | null;
  equipo: string;
  equipoId: string;
  puerto: number;
  etiquetaPuerto: string | null;
};
type Puerto = {
  id: string;
  numero: number;
  tipo: string;
  vlan: number | null;
  etiqueta: string | null;
  destino: Destino | null;
};
type PuertoLibre = { id: string; numero: number; etiqueta: string | null; libre: boolean };

const MEDIOS = [
  { v: "utp_cat6", t: "UTP Cat6" },
  { v: "fibra", t: "Fibra" },
  { v: "coaxial", t: "Coaxial" },
];
const NOMBRE_MEDIO: Record<string, string> = Object.fromEntries(MEDIOS.map((m) => [m.v, m.t]));

export default function PuertosTable({
  puertos,
  otrosEquipos,
  rol,
}: {
  puertos: Puerto[];
  otrosEquipos: { id: string; nombre: string; tipo: string }[];
  rol: Rol;
}) {
  const router = useRouter();
  const puedeEditar = rol === "editor" || rol === "administrador";

  const [editando, setEditando] = useState<Puerto | null>(null);
  const [conectando, setConectando] = useState<Puerto | null>(null);
  const [destinoPuertos, setDestinoPuertos] = useState<PuertoLibre[]>([]);
  const [cargandoPuertos, setCargandoPuertos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardarPuerto(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editando) return;
    setError(null);
    setGuardando(true);
    const f = new FormData(e.currentTarget);
    const vlan = String(f.get("vlan") ?? "");
    const res = await fetch(`/api/puertos/${editando.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ etiqueta: String(f.get("etiqueta") ?? ""), vlan: vlan ? Number(vlan) : null }),
    });
    setGuardando(false);
    if (!res.ok) {
      setError((await res.json().catch(() => null))?.error ?? "No se pudo guardar.");
      return;
    }
    setEditando(null);
    router.refresh();
  }

  async function elegirEquipoDestino(equipoId: string) {
    setDestinoPuertos([]);
    if (!equipoId) return;
    setCargandoPuertos(true);
    const res = await fetch(`/api/equipos/${equipoId}/puertos`);
    setCargandoPuertos(false);
    if (res.ok) setDestinoPuertos(await res.json());
  }

  async function conectar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!conectando) return;
    setError(null);
    setGuardando(true);
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/enlaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        puertoAId: conectando.id,
        puertoBId: String(f.get("puertoB") ?? ""),
        medio: String(f.get("medio") ?? ""),
        etiqueta: String(f.get("etiqueta") ?? ""),
      }),
    });
    setGuardando(false);
    if (!res.ok) {
      setError((await res.json().catch(() => null))?.error ?? "No se pudo conectar.");
      return;
    }
    setConectando(null);
    router.refresh();
  }

  async function desconectar(p: Puerto) {
    if (!p.destino) return;
    if (!confirm(`¿Desconectar el puerto ${p.numero} de «${p.destino.equipo}» (puerto ${p.destino.puerto})?\n\nEl enlace queda dado de baja en el historial.`)) return;
    const res = await fetch(`/api/enlaces/${p.destino.enlaceId}`, { method: "DELETE" });
    if (!res.ok) {
      alert((await res.json().catch(() => null))?.error ?? "No se pudo desconectar.");
      return;
    }
    router.refresh();
  }

  const conectados = puertos.filter((p) => p.destino).length;

  return (
    <>
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-lg font-semibold tracking-tight text-ink">Puertos</h2>
        <p className="text-sm text-ink/60">
          {conectados} de {puertos.length} conectados
        </p>
      </div>

      <div className={cx(card, "overflow-hidden")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="border-b border-line bg-sunken/50">
              <tr>
                <th className={th}>Puerto</th>
                <th className={th}>Tipo</th>
                <th className={th}>VLAN</th>
                <th className={th}>Etiqueta</th>
                <th className={th}>Conectado a</th>
                {puedeEditar && <th className={cx(th, "text-right")}>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {puertos.map((p) => (
                <tr key={p.id} className={fila}>
                  <td className={cx(td, "font-medium tabular-nums")}>{p.numero}</td>
                  <td className={cx(td, "text-ink/70")}>{p.tipo}</td>
                  <td className={cx(td, "tabular-nums text-ink/70")}>{p.vlan ?? "—"}</td>
                  <td className={td}>{p.etiqueta ?? <span className="text-ink/40">—</span>}</td>
                  <td className={td}>
                    {p.destino ? (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Link href={`/equipos/${p.destino.equipoId}`} className="font-medium text-accentink hover:underline">
                          {p.destino.equipo}
                        </Link>
                        <span className="text-ink/60">
                          puerto {p.destino.puerto}
                          {p.destino.etiquetaPuerto ? ` (${p.destino.etiquetaPuerto})` : ""}
                        </span>
                        <Pildora tono="acento">{NOMBRE_MEDIO[p.destino.medio] ?? p.destino.medio}</Pildora>
                        {p.destino.etiquetaCable && <Pildora>Cable {p.destino.etiquetaCable}</Pildora>}
                      </div>
                    ) : (
                      <Pildora>Libre</Pildora>
                    )}
                  </td>
                  {puedeEditar && (
                    <td className={cx(td, "whitespace-nowrap text-right")}>
                      <button className={btn.ghost} onClick={() => { setError(null); setEditando(p); }}>
                        Etiqueta
                      </button>
                      {p.destino ? (
                        <button className={btn.ghostDanger} onClick={() => desconectar(p)}>
                          Desconectar
                        </button>
                      ) : (
                        <button
                          className={btn.ghostAccent}
                          onClick={() => { setError(null); setDestinoPuertos([]); setConectando(p); }}
                        >
                          Conectar
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {puertos.length === 0 && <div className="px-5 py-12 text-center text-sm text-ink/55">Este equipo no tiene puertos.</div>}
      </div>

      {editando && (
        <Modal titulo={`Puerto ${editando.numero}`} onClose={() => setEditando(null)}>
          <form onSubmit={guardarPuerto}>
            <div className="flex flex-col gap-4">
              <label className={label}>
                Etiqueta
                <input name="etiqueta" defaultValue={editando.etiqueta ?? ""} placeholder="Oficina o destino" className={input} />
              </label>
              <label className={label}>
                VLAN
                <input name="vlan" type="number" min={1} max={4094} defaultValue={editando.vlan ?? ""} className={input} />
              </label>
            </div>
            {error && <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}
            <BotonesModal onCancel={() => setEditando(null)} guardando={guardando} />
          </form>
        </Modal>
      )}

      {conectando && (
        <Modal titulo={`Conectar puerto ${conectando.numero}`} onClose={() => setConectando(null)}>
          <form onSubmit={conectar}>
            <div className="flex flex-col gap-4">
              <label className={label}>
                Equipo destino
                <select required defaultValue="" onChange={(e) => elegirEquipoDestino(e.target.value)} className={input}>
                  <option value="" disabled>Selecciona un equipo</option>
                  {otrosEquipos.map((o) => (
                    <option key={o.id} value={o.id}>{o.nombre} ({o.tipo})</option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Puerto destino
                <select name="puertoB" required defaultValue="" disabled={cargandoPuertos} className={input}>
                  <option value="" disabled>{cargandoPuertos ? "Cargando..." : "Selecciona un puerto libre"}</option>
                  {destinoPuertos.filter((d) => d.libre).map((d) => (
                    <option key={d.id} value={d.id}>
                      Puerto {d.numero}{d.etiqueta ? `, ${d.etiqueta}` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Medio
                <select name="medio" defaultValue="utp_cat6" className={input}>
                  {MEDIOS.map((m) => (
                    <option key={m.v} value={m.v}>{m.t}</option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Etiqueta del cable
                <input name="etiqueta" placeholder="Opcional" className={input} />
              </label>
            </div>
            {error && <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}
            <BotonesModal onCancel={() => setConectando(null)} guardando={guardando} textoGuardar="Conectar" />
          </form>
        </Modal>
      )}
    </>
  );
}
