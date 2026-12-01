"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Modal, { BotonesModal } from "@/components/modal";
import { Icono } from "@/components/icons";
import { IconBadge, IconoMas, PageHeader, btn, card, cx, input, label } from "@/components/ui";

type Rol = "lector" | "editor" | "administrador";
type Rack = { id: string; nombre: string; unidadesU: number; equipos: number; usadasU: number };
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
  const [mapas, setMapas] = useState<Set<string>>(new Set());
  const alternarMapa = (id: string) =>
    setMapas((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const agregar = (texto: string, onClick: () => void) => (
    <button className={btn.ghostAccent} onClick={onClick}>
      <IconoMas className="h-3.5 w-3.5" /> {texto}
    </button>
  );
  const acciones = (opts: { editar?: () => void; eliminar?: () => void }) => (
    <>
      {puedeEditar && opts.editar && (
        <button className={btn.icon} onClick={opts.editar} title="Editar" aria-label="Editar">
          <Icono nombre="editar" className="h-4 w-4" />
        </button>
      )}
      {puedeBorrar && opts.eliminar && (
        <button className={btn.iconDanger} onClick={opts.eliminar} title="Eliminar" aria-label="Eliminar">
          <Icono nombre="eliminar" className="h-4 w-4" />
        </button>
      )}
    </>
  );
  const enc = encodeURIComponent;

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
        <div className={cx(card, "flex flex-col items-center gap-3 px-6 py-14 text-center")}>
          <IconBadge nombre="sedes" className="h-14 w-14 rounded-2xl" />
          <p className="text-sm text-ink/60">Aún no hay sedes. Empieza creando la primera.</p>
          {puedeEditar && (
            <button onClick={() => abrir({ modo: "crear", tipo: "sedes" })} className={cx(btn.primary, "mt-2")}>
              <IconoMas /> Crear sede
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col gap-6">
        {sedes.map((sede, i) => {
          const nSalas = sede.pisos.reduce((a, p) => a + p.salas.length, 0);
          const nRacks = sede.pisos.reduce((a, p) => a + p.salas.reduce((b, sa) => b + sa.racks.length, 0), 0);
          const nEquipos = sede.pisos.reduce(
            (a, p) => a + p.salas.reduce((b, sa) => b + sa.racks.reduce((c, r) => c + r.equipos, 0), 0),
            0,
          );
          const verMapa = mapas.has(sede.id) && !!sede.direccion;
          const chips = [
            { n: sede.pisos.length, t: sede.pisos.length === 1 ? "piso" : "pisos" },
            { n: nSalas, t: nSalas === 1 ? "sala" : "salas" },
            { n: nRacks, t: nRacks === 1 ? "rack" : "racks" },
            { n: nEquipos, t: nEquipos === 1 ? "equipo" : "equipos" },
          ];

          return (
            <section
              key={sede.id}
              className={cx(card, "reveal overflow-hidden")}
              style={{ "--i": i } as React.CSSProperties}
            >
              {/* Cabecera de la sede */}
              <div className="relative border-b border-line bg-gradient-to-br from-accent/[0.07] to-transparent p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <IconBadge nombre="sedes" className="h-12 w-12 rounded-2xl" />
                    <div>
                      <h2 className="text-xl font-semibold tracking-tight text-ink">{sede.nombre}</h2>
                      {sede.direccion ? (
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink/60">
                          <Icono nombre="ubicaciones" className="h-4 w-4 shrink-0" />
                          {sede.direccion}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-sm text-ink/45">Sin dirección registrada</p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {chips.map((c) => (
                          <span key={c.t} className="rounded-full bg-surface/80 px-2.5 py-1 text-xs text-ink/65 ring-1 ring-line">
                            <b className="font-semibold text-ink">{c.n}</b> {c.t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {sede.direccion && (
                      <>
                        <button className={btn.secondary} onClick={() => alternarMapa(sede.id)} aria-expanded={verMapa}>
                          <Icono nombre="mapa" className="h-4 w-4" />
                          {verMapa ? "Ocultar mapa" : "Ver mapa"}
                        </button>
                        <a
                          className={btn.primary}
                          href={`https://www.google.com/maps/dir/?api=1&destination=${enc(sede.direccion)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Icono nombre="ruta" className="h-4 w-4" />
                          Cómo llegar
                        </a>
                      </>
                    )}
                    {acciones({
                      editar: () => abrir({ modo: "editar", tipo: "sedes", id: sede.id, valores: { nombre: sede.nombre, direccion: sede.direccion } }),
                      eliminar: () => eliminar("sedes", sede.id, sede.nombre, "Se eliminarán también sus pisos, salas, racks, equipos, puertos y enlaces."),
                    })}
                  </div>
                </div>

                {verMapa && sede.direccion && (
                  <div className="mt-5 animate-rise overflow-hidden rounded-2xl border border-line">
                    <iframe
                      title={`Mapa de ${sede.nombre}`}
                      src={`https://www.google.com/maps?q=${enc(sede.direccion)}&z=16&output=embed`}
                      className="h-72 w-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                    <div className="flex items-center justify-between gap-3 bg-surface px-4 py-2.5 text-xs text-ink/55">
                      <span>Ubicación según la dirección registrada.</span>
                      <a
                        className="inline-flex items-center gap-1 text-accentink hover:underline"
                        href={`https://www.google.com/maps/search/?api=1&query=${enc(sede.direccion)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Abrir en Google Maps <Icono nombre="externo" className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                )}

                {!sede.direccion && puedeEditar && (
                  <p className="mt-4 text-xs text-ink/50">
                    Agrega una dirección (con ciudad) en <b>Editar</b> para ver el mapa y la ruta.
                  </p>
                )}
              </div>

              {/* Pisos */}
              <div className="p-6">
                <div className="mb-1 flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink/45">Distribución</p>
                  {puedeEditar && agregar("Agregar piso", () => abrir({ modo: "crear", tipo: "pisos", padreId: sede.id }))}
                </div>

                {sede.pisos.length === 0 && (
                  <p className="rounded-xl bg-sunken/60 px-4 py-6 text-center text-sm text-ink/50">Esta sede aún no tiene pisos.</p>
                )}

                <div className="flex flex-col gap-4">
                  {sede.pisos.map((piso) => (
                    <div key={piso.id} className="rounded-2xl border border-line p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2.5 text-sm font-semibold text-ink">
                          <span className="grid h-8 w-8 place-items-center rounded-lg bg-sunken text-ink/60">
                            <Icono nombre="pisos" className="h-4 w-4" />
                          </span>
                          Piso {piso.numero}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1">
                          {puedeEditar && agregar("Agregar sala", () => abrir({ modo: "crear", tipo: "salas", padreId: piso.id }))}
                          {acciones({
                            editar: () => abrir({ modo: "editar", tipo: "pisos", id: piso.id, valores: { numero: piso.numero } }),
                            eliminar: () => eliminar("pisos", piso.id, `Piso ${piso.numero}`, "Se eliminarán también sus salas, racks, equipos, puertos y enlaces."),
                          })}
                        </div>
                      </div>

                      {piso.salas.length === 0 && <p className="mt-3 text-xs text-ink/50">Este piso aún no tiene salas.</p>}

                      <div className="mt-3 flex flex-col gap-3">
                        {piso.salas.map((sala) => (
                          <div key={sala.id} className="rounded-xl bg-sunken/60 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="flex items-center gap-2 text-sm font-medium text-ink">
                                <Icono nombre="sala" className="h-4 w-4 text-ink/50" />
                                {sala.nombre}
                              </p>
                              <div className="flex flex-wrap items-center gap-1">
                                {puedeEditar && agregar("Agregar rack", () => abrir({ modo: "crear", tipo: "racks", padreId: sala.id, valores: { unidadesU: 42 } }))}
                                {acciones({
                                  editar: () => abrir({ modo: "editar", tipo: "salas", id: sala.id, valores: { nombre: sala.nombre } }),
                                  eliminar: () => eliminar("salas", sala.id, sala.nombre, "Se eliminarán también sus racks, equipos, puertos y enlaces."),
                                })}
                              </div>
                            </div>

                            {sala.racks.length > 0 ? (
                              <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-3">
                                {sala.racks.map((rack) => {
                                  const pct = Math.min(100, Math.round((rack.usadasU / rack.unidadesU) * 100));
                                  return (
                                    <div
                                      key={rack.id}
                                      className="card-hover flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-line bg-surface p-4"
                                    >
                                      <IconBadge nombre="rack" tono={pct >= 85 ? "peligro" : pct >= 60 ? "aviso" : "acento"} />
                                      <div className="min-w-[140px] flex-1">
                                        <p className="text-sm font-medium text-ink">{rack.nombre}</p>
                                        <p className="text-xs text-ink/55">
                                          {rack.equipos} {rack.equipos === 1 ? "equipo" : "equipos"} · {rack.unidadesU} U
                                        </p>
                                      </div>
                                      <div className="w-full sm:w-52">
                                        <div className="mb-1 flex justify-between text-xs text-ink/55">
                                          <span>Ocupación</span>
                                          <span className="tabular-nums">
                                            {rack.usadasU} de {rack.unidadesU} U
                                          </span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-sunken">
                                          <div
                                            className={cx(
                                              "h-full origin-left animate-grow rounded-full",
                                              pct >= 85 ? "bg-danger" : pct >= 60 ? "bg-warn" : "bg-accent",
                                            )}
                                            style={{ width: `${Math.max(pct, rack.usadasU > 0 ? 3 : 0)}%` }}
                                          />
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        {acciones({
                                          editar: () => abrir({ modo: "editar", tipo: "racks", id: rack.id, valores: { nombre: rack.nombre, unidadesU: rack.unidadesU } }),
                                          eliminar: () => eliminar("racks", rack.id, rack.nombre, "Se eliminarán también sus equipos, puertos y enlaces."),
                                        })}
                                        <Link href={`/racks/${rack.id}`} className={cx(btn.secondary, "!py-2")}>
                                          Ver rack
                                          <Icono nombre="flecha" className="h-4 w-4" />
                                        </Link>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="mt-2 text-xs text-ink/50">Esta sala aún no tiene racks.</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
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
                  <input
                    name="direccion"
                    defaultValue={String(v.direccion ?? "")}
                    placeholder="Ej: Calle 94 #60-36, Bogotá"
                    className={input}
                  />
                  <span className="text-xs font-normal text-ink/50">Incluye la ciudad para que el mapa la ubique bien.</span>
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
