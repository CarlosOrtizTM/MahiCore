"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Modal, { BotonesModal } from "@/components/modal";
import { IconoMas, PageHeader, btn, card, cx, input, label } from "@/components/ui";

type Rol = "lector" | "editor" | "administrador";
type Rack = { id: string; nombre: string; unidadesU: number; equipos: number };
type Sala = { id: string; nombre: string; racks: Rack[] };
type Piso = { id: string; numero: number; salas: Sala[] };
type Sede = { id: string; nombre: string; direccion: string | null; pisos: Piso[] };

type Tipo = "sedes" | "pisos" | "salas" | "racks";
type Dialogo = {
  modo: "crear" | "editar";
  tipo: Tipo;
  padreId?: string; // sedeId, pisoId o salaId según el tipo
  id?: string;
  valores?: Record<string, string | number | null>;
};

const TITULO: Record<Tipo, string> = { sedes: "sede", pisos: "piso", salas: "sala", racks: "rack" };
const TITULO_NUEVO: Record<Tipo, string> = { sedes: "Nueva sede", pisos: "Nuevo piso", salas: "Nueva sala", racks: "Nuevo rack" };
const PADRE: Partial<Record<Tipo, string>> = { pisos: "sedeId", salas: "pisoId", racks: "salaId" };

export default function UbicacionesTree({ sedes, rol }: { sedes: Sede[]; rol: Rol }) {
  const router = useRouter();
  const puedeEditar = rol === "editor" || rol === "administrador";
  const puedeBorrar = rol === "administrador";

  const [dlg, setDlg] = useState<Dialogo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  function abrir(d: Dialogo) {
    setError(null);
    setDlg(d);
  }

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!dlg) return;
    setError(null);
    setGuardando(true);

    const f = new FormData(e.currentTarget);
    const t = (k: string) => String(f.get(k) ?? "");
    const body: Record<string, unknown> = {};
    if (dlg.tipo === "sedes") {
      body.nombre = t("nombre");
      body.direccion = t("direccion");
    } else if (dlg.tipo === "pisos") {
      body.numero = Number(t("numero"));
    } else if (dlg.tipo === "salas") {
      body.nombre = t("nombre");
    } else {
      body.nombre = t("nombre");
      body.unidadesU = Number(t("unidadesU"));
    }
    if (dlg.modo === "crear" && PADRE[dlg.tipo]) body[PADRE[dlg.tipo]!] = dlg.padreId;

    const url =
      dlg.modo === "crear" ? `/api/ubicaciones/${dlg.tipo}` : `/api/ubicaciones/${dlg.tipo}/${dlg.id}`;
    const res = await fetch(url, {
      method: dlg.modo === "crear" ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setGuardando(false);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "No se pudo guardar.");
      return;
    }
    setDlg(null);
    router.refresh();
  }

  async function eliminar(tipo: Tipo, id: string, nombre: string, aviso: string) {
    if (!confirm(`¿Eliminar ${TITULO[tipo]} "${nombre}"?\n\n${aviso}`)) return;
    const res = await fetch(`/api/ubicaciones/${tipo}/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      alert(data?.error ?? "No se pudo eliminar.");
      return;
    }
    router.refresh();
  }

  const v = dlg?.valores ?? {};
  const agregar = (texto: string, onClick: () => void) => (
    <button className={btn.ghostAccent} onClick={onClick}>
      <IconoMas className="h-3.5 w-3.5" /> {texto}
    </button>
  );

  return (
    <>
      <PageHeader titulo="Ubicaciones" descripcion="Sedes, pisos, salas y racks donde viven tus equipos.">
        {puedeEditar && (
          <button onClick={() => abrir({ modo: "crear", tipo: "sedes" })} className={btn.primary}>
            <IconoMas /> Nueva sede
          </button>
        )}
      </PageHeader>

      {sedes.length === 0 && (
        <div className={cx(card, "px-6 py-14 text-center")}>
          <p className="text-sm text-ink/60">Aún no hay sedes. Empieza creando la primera.</p>
          {puedeEditar && (
            <button onClick={() => abrir({ modo: "crear", tipo: "sedes" })} className={cx(btn.primary, "mt-5")}>
              <IconoMas /> Crear sede
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col gap-5">
        {sedes.map((sede) => (
          <section key={sede.id} className={cx(card, "p-6")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-ink">{sede.nombre}</h2>
                {sede.direccion && <p className="mt-0.5 text-sm text-ink/60">{sede.direccion}</p>}
              </div>
              <div className="flex flex-wrap items-center">
                {puedeEditar && agregar("Agregar piso", () => abrir({ modo: "crear", tipo: "pisos", padreId: sede.id }))}
                {puedeEditar && (
                  <button
                    className={btn.ghost}
                    onClick={() => abrir({ modo: "editar", tipo: "sedes", id: sede.id, valores: { nombre: sede.nombre, direccion: sede.direccion } })}
                  >
                    Editar
                  </button>
                )}
                {puedeBorrar && (
                  <button
                    className={btn.ghostDanger}
                    onClick={() => eliminar("sedes", sede.id, sede.nombre, "Se eliminarán también sus pisos, salas, racks, equipos, puertos y enlaces.")}
                  >
                    Eliminar
                  </button>
                )}
              </div>
            </div>

            {sede.pisos.length === 0 && <p className="mt-4 text-sm text-ink/50">Esta sede aún no tiene pisos.</p>}

            {sede.pisos.map((piso) => (
              <div key={piso.id} className="mt-5 border-l-2 border-line pl-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">Piso {piso.numero}</h3>
                  <div className="flex flex-wrap items-center">
                    {puedeEditar && agregar("Agregar sala", () => abrir({ modo: "crear", tipo: "salas", padreId: piso.id }))}
                    {puedeEditar && (
                      <button className={btn.ghost} onClick={() => abrir({ modo: "editar", tipo: "pisos", id: piso.id, valores: { numero: piso.numero } })}>
                        Editar
                      </button>
                    )}
                    {puedeBorrar && (
                      <button
                        className={btn.ghostDanger}
                        onClick={() => eliminar("pisos", piso.id, `Piso ${piso.numero}`, "Se eliminarán también sus salas, racks, equipos, puertos y enlaces.")}
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>

                {piso.salas.map((sala) => (
                  <div key={sala.id} className="mt-3 rounded-xl bg-sunken/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-ink">{sala.nombre}</p>
                      <div className="flex flex-wrap items-center">
                        {puedeEditar && agregar("Agregar rack", () => abrir({ modo: "crear", tipo: "racks", padreId: sala.id, valores: { unidadesU: 42 } }))}
                        {puedeEditar && (
                          <button className={btn.ghost} onClick={() => abrir({ modo: "editar", tipo: "salas", id: sala.id, valores: { nombre: sala.nombre } })}>
                            Editar
                          </button>
                        )}
                        {puedeBorrar && (
                          <button
                            className={btn.ghostDanger}
                            onClick={() => eliminar("salas", sala.id, sala.nombre, "Se eliminarán también sus racks, equipos, puertos y enlaces.")}
                          >
                            Eliminar
                          </button>
                        )}
                      </div>
                    </div>

                    {sala.racks.length > 0 ? (
                      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {sala.racks.map((rack) => (
                          <div key={rack.id} className="rounded-xl border border-line bg-surface p-4">
                            <p className="text-sm font-medium text-ink">{rack.nombre}</p>
                            <p className="mt-0.5 text-xs text-ink/55">
                              {rack.unidadesU} U, {rack.equipos} {rack.equipos === 1 ? "equipo" : "equipos"}
                            </p>
                            <div className="-ml-2.5 mt-3 flex flex-wrap items-center">
                              <Link href={`/racks/${rack.id}`} className={btn.ghostAccent}>
                                Ver rack
                              </Link>
                              {puedeEditar && (
                                <button
                                  className={btn.ghost}
                                  onClick={() => abrir({ modo: "editar", tipo: "racks", id: rack.id, valores: { nombre: rack.nombre, unidadesU: rack.unidadesU } })}
                                >
                                  Editar
                                </button>
                              )}
                              {puedeBorrar && (
                                <button
                                  className={btn.ghostDanger}
                                  onClick={() => eliminar("racks", rack.id, rack.nombre, "Se eliminarán también sus equipos, puertos y enlaces.")}
                                >
                                  Eliminar
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-ink/50">Esta sala aún no tiene racks.</p>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </section>
        ))}
      </div>

      {dlg && (
        <Modal titulo={dlg.modo === "crear" ? TITULO_NUEVO[dlg.tipo] : `Editar ${TITULO[dlg.tipo]}`} onClose={() => setDlg(null)}>
          <form onSubmit={guardar}>
            <div className="flex flex-col gap-4">
              {dlg.tipo === "pisos" ? (
                <label className={label}>
                  Número de piso
                  <input name="numero" type="number" required defaultValue={v.numero ?? ""} className={input} />
                </label>
              ) : (
                <label className={label}>
                  Nombre
                  <input name="nombre" required defaultValue={String(v.nombre ?? "")} className={input} />
                </label>
              )}
              {dlg.tipo === "sedes" && (
                <label className={label}>
                  Dirección
                  <input name="direccion" defaultValue={String(v.direccion ?? "")} className={input} />
                </label>
              )}
              {dlg.tipo === "racks" && (
                <label className={label}>
                  Unidades (U)
                  <input name="unidadesU" type="number" min={1} max={60} required defaultValue={v.unidadesU ?? 42} className={input} />
                </label>
              )}
            </div>
            {error && <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}
            <BotonesModal onCancel={() => setDlg(null)} guardando={guardando} />
          </form>
        </Modal>
      )}
    </>
  );
}
