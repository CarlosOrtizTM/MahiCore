"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Modal, { BotonesModal } from "@/components/modal";
import { EquipoIcono, TipoGlifo, etiquetaTipo } from "@/components/equipo-icono";
import { EstadoBadge, IconoMas, PageHeader, Vacio, btn, card, cx, fila, input, label, td, th } from "@/components/ui";

type Rol = "lector" | "editor" | "administrador";
type Equipo = {
  id: string;
  nombre: string;
  tipo: string;
  estado: string;
  salaId: string;
  salaNombre: string;
  rackId: string | null;
  rackNombre: string | null;
  uInicio: number | null;
  alturaU: number;
  responsableId: string | null;
  responsableNombre: string | null;
  direccionIp: string | null;
  dns: string | null;
  marca: string | null;
  modelo: string | null;
  descripcion: string | null;
};
type Opcion = { id: string; etiqueta: string };

const TIPOS = ["switch", "router", "firewall", "camara", "access_point", "servidor", "patch_panel", "otro"];
const ESTADOS = ["activo", "mantenimiento", "baja"];

export default function EquiposTable({
  equipos,
  salas,
  racks,
  responsables,
  rol,
}: {
  equipos: Equipo[];
  salas: Opcion[];
  racks: (Opcion & { unidadesU: number })[];
  responsables: { id: string; nombre: string }[];
  rol: Rol;
}) {
  const router = useRouter();
  const puedeEditar = rol === "editor" || rol === "administrador";
  const puedeBorrar = rol === "administrador";

  const [modal, setModal] = useState<{ modo: "crear" | "editar"; equipo?: Equipo } | null>(null);
  const [rackSel, setRackSel] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  function abrir(modo: "crear" | "editar", equipo?: Equipo) {
    setError(null);
    setRackSel(equipo?.rackId ?? "");
    setModal({ modo, equipo });
  }

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!modal) return;
    setError(null);
    setGuardando(true);

    const f = new FormData(e.currentTarget);
    const texto = (k: string) => String(f.get(k) ?? "");
    const rackId = texto("rackId") || null;
    const body = {
      nombre: texto("nombre"),
      tipo: texto("tipo"),
      estado: texto("estado"),
      rackId,
      salaId: rackId ? null : texto("salaId") || null,
      uInicio: rackId && texto("uInicio") ? Number(texto("uInicio")) : null,
      alturaU: texto("alturaU") ? Number(texto("alturaU")) : 1,
      responsableId: texto("responsableId") || null,
      direccionIp: texto("direccionIp") || null,
      dns: texto("dns") || null,
      marca: texto("marca") || null,
      modelo: texto("modelo") || null,
      descripcion: texto("descripcion") || null,
      ...(modal.modo === "crear"
        ? { cantidadPuertos: texto("cantidadPuertos") ? Number(texto("cantidadPuertos")) : null }
        : {}),
    };

    const editar = modal.modo === "editar" && modal.equipo;
    const res = await fetch(editar ? `/api/equipos/${modal.equipo!.id}` : "/api/equipos", {
      method: editar ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setGuardando(false);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "No se pudo guardar.");
      return;
    }
    setModal(null);
    router.refresh();
  }

  async function eliminar(eq: Equipo) {
    if (!confirm(`¿Eliminar el equipo "${eq.nombre}"?\n\nTambién se eliminarán sus puertos y enlaces.`)) return;
    const res = await fetch(`/api/equipos/${eq.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      alert(data?.error ?? "No se pudo eliminar.");
      return;
    }
    router.refresh();
  }

  const ubicacionRack = (eq: Equipo) =>
    eq.rackNombre
      ? `${eq.rackNombre}${eq.uInicio ? `, U${eq.uInicio}${eq.alturaU > 1 ? `–U${eq.uInicio + eq.alturaU - 1}` : ""}` : ""}`
      : "—";

  return (
    <>
      <PageHeader titulo="Equipos" descripcion="Switches, routers, patch panels y demás equipos de la red.">
        {puedeEditar && (
          <button
            onClick={() => abrir("crear")}
            disabled={salas.length === 0}
            title={salas.length === 0 ? "Primero crea una sala en Ubicaciones" : undefined}
            className={btn.primary}
          >
            <IconoMas /> Nuevo equipo
          </button>
        )}
      </PageHeader>

      {puedeEditar && salas.length === 0 && (
        <p className="mb-4 rounded-xl bg-warn/15 px-4 py-3 text-sm text-warn">
          Para registrar equipos primero crea una sede, un piso y una sala en Ubicaciones.
        </p>
      )}

      <div className={cx(card, "overflow-hidden")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead className="border-b border-line bg-sunken/50">
              <tr>
                <th className={th}>Nombre</th>
                <th className={th}>Tipo</th>
                <th className={th}>IP</th>
                <th className={th}>Estado</th>
                <th className={th}>Sala</th>
                <th className={th}>Rack y unidad</th>
                <th className={th}>Responsable</th>
                <th className={cx(th, "text-right")}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {equipos.map((eq) => (
                <tr key={eq.id} className={fila}>
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <EquipoIcono tipo={eq.tipo} className="h-9 w-9" />
                      <Link href={`/equipos/${eq.id}`} className="font-medium text-accentink hover:underline">
                        {eq.nombre}
                      </Link>
                    </div>
                  </td>
                  <td className={cx(td, "text-ink/70")}>{etiquetaTipo(eq.tipo)}</td>
                  <td className={cx(td, "font-mono text-[13px] text-ink/70")}>{eq.direccionIp ?? "—"}</td>
                  <td className={td}>
                    <EstadoBadge estado={eq.estado} />
                  </td>
                  <td className={td}>{eq.salaNombre}</td>
                  <td className={td}>{ubicacionRack(eq)}</td>
                  <td className={cx(td, "text-ink/70")}>{eq.responsableNombre ?? "—"}</td>
                  <td className={cx(td, "whitespace-nowrap text-right")}>
                    <Link href={`/equipos/${eq.id}`} className={btn.ghostAccent}>
                      Puertos
                    </Link>
                    {puedeEditar && (
                      <button onClick={() => abrir("editar", eq)} className={btn.ghost}>
                        Editar
                      </button>
                    )}
                    {puedeBorrar && (
                      <button onClick={() => eliminar(eq)} className={btn.ghostDanger}>
                        Eliminar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {equipos.length === 0 && <Vacio>Aún no hay equipos registrados.</Vacio>}
      </div>

      {modal && (
        <Modal titulo={modal.modo === "crear" ? "Nuevo equipo" : "Editar equipo"} onClose={() => setModal(null)}>
          <form onSubmit={guardar}>
            <div className="flex flex-col gap-4">
              <label className={label}>
                Nombre
                <input name="nombre" required defaultValue={modal.equipo?.nombre ?? ""} className={input} />
              </label>

              <fieldset>
                <legend className="mb-1.5 text-sm font-medium text-ink">Tipo de equipo</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {TIPOS.map((t) => (
                    <label key={t} className="cursor-pointer">
                      <input
                        type="radio"
                        name="tipo"
                        value={t}
                        defaultChecked={(modal.equipo?.tipo ?? "switch") === t}
                        className="peer sr-only"
                      />
                      <span className="flex flex-col items-center gap-1.5 rounded-xl border border-line px-2 py-3 text-xs text-ink/65 transition hover:bg-sunken peer-checked:border-accent peer-checked:bg-accent/10 peer-checked:text-accentink peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                        <TipoGlifo tipo={t} className="h-6 w-6" />
                        {etiquetaTipo(t)}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 gap-3">
                <label className={label}>
                  Estado
                  <select name="estado" defaultValue={modal.equipo?.estado ?? "activo"} className={input}>
                    {ESTADOS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className={label}>
                Rack
                <select name="rackId" value={rackSel} onChange={(e) => setRackSel(e.target.value)} className={input}>
                  <option value="">Sin rack</option>
                  {racks.map((r) => (
                    <option key={r.id} value={r.id}>{r.etiqueta}</option>
                  ))}
                </select>
              </label>

              {!rackSel && (
                <label className={label}>
                  Sala
                  <select name="salaId" required defaultValue={modal.equipo?.salaId ?? ""} className={input}>
                    <option value="" disabled>Selecciona una sala</option>
                    {salas.map((s) => (
                      <option key={s.id} value={s.id}>{s.etiqueta}</option>
                    ))}
                  </select>
                </label>
              )}

              <div>
                <div className="grid grid-cols-2 gap-3">
                  <label className={label}>
                    Unidad U inicial
                    <input
                      name="uInicio"
                      type="number"
                      min={1}
                      required={!!rackSel}
                      disabled={!rackSel}
                      defaultValue={modal.equipo?.uInicio ?? ""}
                      className={input}
                    />
                  </label>
                  <label className={label}>
                    Altura en U
                    <input
                      name="alturaU"
                      type="number"
                      min={1}
                      required={!!rackSel}
                      disabled={!rackSel}
                      defaultValue={modal.equipo?.alturaU ?? 1}
                      className={input}
                    />
                  </label>
                </div>
                {!rackSel && <p className="mt-1.5 text-xs text-ink/55">Elige un rack para asignar unidades U.</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className={label}>
                  Dirección IP
                  <input name="direccionIp" defaultValue={modal.equipo?.direccionIp ?? ""} placeholder="10.0.0.1" className={cx(input, "font-mono")} />
                </label>
                <label className={label}>
                  Servidores DNS
                  <input name="dns" defaultValue={modal.equipo?.dns ?? ""} placeholder="8.8.8.8, 1.1.1.1" className={cx(input, "font-mono")} />
                </label>
                <label className={label}>
                  Marca
                  <input name="marca" defaultValue={modal.equipo?.marca ?? ""} className={input} />
                </label>
                <label className={label}>
                  Modelo
                  <input name="modelo" defaultValue={modal.equipo?.modelo ?? ""} className={input} />
                </label>
              </div>

              {modal.modo === "crear" && (
                <label className={label}>
                  Cantidad de puertos
                  <input name="cantidadPuertos" type="number" min={0} max={96} placeholder="Por defecto según el tipo" className={input} />
                </label>
              )}

              <label className={label}>
                Descripción
                <input name="descripcion" defaultValue={modal.equipo?.descripcion ?? ""} className={input} />
              </label>

              <label className={label}>
                Responsable
                <select name="responsableId" defaultValue={modal.equipo?.responsableId ?? ""} className={input}>
                  <option value="">Sin responsable</option>
                  {responsables.map((r) => (
                    <option key={r.id} value={r.id}>{r.nombre}</option>
                  ))}
                </select>
              </label>
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>
            )}
            <BotonesModal onCancel={() => setModal(null)} guardando={guardando} />
          </form>
        </Modal>
      )}
    </>
  );
}
