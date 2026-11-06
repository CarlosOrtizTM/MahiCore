"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Modal, { BotonesModal } from "@/components/modal";
import { IconoMas, PageHeader, Vacio, btn, card, cx, fila, input, label, td, th } from "@/components/ui";

type Rol = "lector" | "editor" | "administrador";
type Fila = {
  id: string;
  nombre: string;
  email: string;
  cargo: string | null;
  telefono: string | null;
  equipos: number;
  cuentas: number;
};

export default function ResponsablesTable({ filas, rol }: { filas: Fila[]; rol: Rol }) {
  const router = useRouter();
  const puedeEditar = rol === "editor" || rol === "administrador";
  const puedeBorrar = rol === "administrador";

  const [modal, setModal] = useState<{ modo: "crear" | "editar"; fila?: Fila } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!modal) return;
    setError(null);
    setGuardando(true);

    const f = new FormData(e.currentTarget);
    const body = {
      nombre: String(f.get("nombre") ?? ""),
      email: String(f.get("email") ?? ""),
      cargo: String(f.get("cargo") ?? ""),
      telefono: String(f.get("telefono") ?? ""),
    };
    const editar = modal.modo === "editar" && modal.fila;
    const res = await fetch(editar ? `/api/responsables/${modal.fila!.id}` : "/api/responsables", {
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

  async function eliminar(fila: Fila) {
    const aviso =
      fila.equipos + fila.cuentas > 0
        ? `\n\nTiene ${fila.equipos} equipo(s) y ${fila.cuentas} cuenta(s) asociados; quedarán sin responsable.`
        : "";
    if (!confirm(`¿Eliminar a "${fila.nombre}"?${aviso}`)) return;

    const res = await fetch(`/api/responsables/${fila.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      alert(data?.error ?? "No se pudo eliminar.");
      return;
    }
    router.refresh();
  }

  return (
    <>
      <PageHeader titulo="Responsables" descripcion="Personas a cargo de los equipos y de las cuentas.">
        {puedeEditar && (
          <button onClick={() => { setError(null); setModal({ modo: "crear" }); }} className={btn.primary}>
            <IconoMas /> Nuevo responsable
          </button>
        )}
      </PageHeader>

      <div className={cx(card, "overflow-hidden")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-line bg-sunken/50">
              <tr>
                <th className={th}>Nombre</th>
                <th className={th}>Email</th>
                <th className={th}>Cargo</th>
                <th className={th}>Teléfono</th>
                <th className={cx(th, "text-center")}>Equipos</th>
                <th className={cx(th, "text-center")}>Cuentas</th>
                {puedeEditar && <th className={cx(th, "text-right")}>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {filas.map((r) => (
                <tr key={r.id} className={fila}>
                  <td className={cx(td, "font-medium")}>{r.nombre}</td>
                  <td className={td}>{r.email}</td>
                  <td className={cx(td, "text-ink/70")}>{r.cargo ?? "—"}</td>
                  <td className={cx(td, "text-ink/70")}>{r.telefono ?? "—"}</td>
                  <td className={cx(td, "text-center tabular-nums")}>{r.equipos}</td>
                  <td className={cx(td, "text-center tabular-nums")}>{r.cuentas}</td>
                  {puedeEditar && (
                    <td className={cx(td, "whitespace-nowrap text-right")}>
                      <button onClick={() => { setError(null); setModal({ modo: "editar", fila: r }); }} className={btn.ghostAccent}>
                        Editar
                      </button>
                      {puedeBorrar && (
                        <button onClick={() => eliminar(r)} className={btn.ghostDanger}>
                          Eliminar
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filas.length === 0 && <Vacio>Aún no hay responsables registrados.</Vacio>}
      </div>

      {modal && (
        <Modal titulo={modal.modo === "crear" ? "Nuevo responsable" : "Editar responsable"} onClose={() => setModal(null)}>
          <form onSubmit={guardar}>
            <div className="flex flex-col gap-4">
              <label className={label}>
                Nombre
                <input name="nombre" required defaultValue={modal.fila?.nombre ?? ""} className={input} />
              </label>
              <label className={label}>
                Email
                <input name="email" type="email" required defaultValue={modal.fila?.email ?? ""} className={input} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className={label}>
                  Cargo
                  <input name="cargo" defaultValue={modal.fila?.cargo ?? ""} className={input} />
                </label>
                <label className={label}>
                  Teléfono
                  <input name="telefono" defaultValue={modal.fila?.telefono ?? ""} className={input} />
                </label>
              </div>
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
