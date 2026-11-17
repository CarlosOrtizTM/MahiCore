"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Modal, { BotonesModal } from "@/components/modal";
import { Icono } from "@/components/icons";
import { IconoMas, PageHeader, Pildora, Vacio, btn, card, cx, fila, input, label, td, th } from "@/components/ui";

type Rol = "lector" | "editor" | "administrador";
type Opcion = { id: string; nombre: string };
type Cuenta = {
  id: string;
  servicio: string;
  usuario: string;
  vence: string | null;
  equipo: Opcion | null;
  responsable: Opcion | null;
};
type Registro = { id: string; fecha: string; usuario: string; accion: string; detalle: Record<string, unknown> | null };

const SEGUNDOS_VISIBLE = 30;

const ACCIONES: Record<string, string> = {
  "cuenta.crear": "Creó una credencial",
  "cuenta.modificar": "Modificó una credencial",
  "cuenta.rotar": "Cambió una contraseña",
  "cuenta.revelar": "Reveló una contraseña",
  "cuenta.eliminar": "Eliminó una credencial",
  "usuario.crear": "Creó un usuario",
  "usuario.modificar": "Modificó un usuario",
  "usuario.restablecer_password": "Restableció una contraseña de usuario",
};

const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Convierte el detalle técnico del registro en frases cortas: "Usuario: JOSE_V · Rol: Lector". */
function formatearDetalle(accion: string, d: Record<string, unknown> | null): string {
  if (!d) return "—";
  const partes: string[] = [];
  const texto = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : null);

  if (accion.startsWith("usuario.")) {
    const objetivo = texto(d.objetivo);
    if (objetivo) partes.push(`Usuario: ${objetivo}`);
    const rol = texto(d.rol);
    if (rol) partes.push(`Rol: ${mayus(rol)}`);
    const cambios = d.cambios;
    if (cambios && typeof cambios === "object") {
      const c = cambios as Record<string, unknown>;
      const nuevoRol = texto(c.role);
      if (nuevoRol) partes.push(`Nuevo rol: ${mayus(nuevoRol)}`);
      if (typeof c.activo === "boolean") partes.push(`Estado: ${c.activo ? "Activado" : "Desactivado"}`);
    }
  } else if (accion.startsWith("cuenta.")) {
    const servicio = texto(d.servicio);
    if (servicio) partes.push(`Servicio: ${servicio}`);
    const cuenta = texto(d.usuario);
    if (cuenta) partes.push(`Cuenta: ${cuenta}`);
  }

  if (partes.length === 0) {
    for (const [k, v] of Object.entries(d)) {
      const t = texto(v);
      if (t) partes.push(`${mayus(k)}: ${t}`);
    }
  }
  return partes.length ? partes.join(" · ") : "—";
}

function estadoVencimiento(vence: string | null): "vencida" | "pronto" | null {
  if (!vence) return null;
  const dias = (new Date(vence + "T00:00:00Z").getTime() - Date.now()) / 86_400_000;
  if (dias < 0) return "vencida";
  if (dias <= 30) return "pronto";
  return null;
}

const fechaCorta = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("es-CO", { timeZone: "UTC" });

export default function BovedaPanel({
  rol,
  cuentas,
  equipos,
  responsables,
  registros,
}: {
  rol: Rol;
  cuentas: Cuenta[];
  equipos: Opcion[];
  responsables: Opcion[];
  registros: Registro[];
}) {
  const router = useRouter();
  const puedeEditar = rol !== "lector";
  const esAdmin = rol === "administrador";

  const [formulario, setFormulario] = useState<{ cuenta: Cuenta | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [revelada, setRevelada] = useState<{ servicio: string; usuario: string; password: string } | null>(null);
  const [restan, setRestan] = useState(SEGUNDOS_VISIBLE);
  const [copiado, setCopiado] = useState(false);

  // La contraseña revelada se oculta sola a los 30 segundos.
  useEffect(() => {
    if (!revelada) return;
    setRestan(SEGUNDOS_VISIBLE);
    const t = setInterval(() => {
      setRestan((s) => {
        if (s <= 1) {
          setRevelada(null);
          return SEGUNDOS_VISIBLE;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [revelada]);

  async function llamar(url: string, method: string, body?: unknown) {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, data };
  }

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formulario) return;
    setError(null);
    setGuardando(true);
    const f = new FormData(e.currentTarget);
    const editando = formulario.cuenta;
    const cuerpo: Record<string, unknown> = {
      servicio: String(f.get("servicio") ?? ""),
      usuario: String(f.get("usuario") ?? ""),
      equipoId: String(f.get("equipoId") ?? "") || null,
      responsableId: String(f.get("responsableId") ?? "") || null,
      fechaVencimiento: String(f.get("fechaVencimiento") ?? "") || null,
    };
    const pass = String(f.get("password") ?? "");
    if (!editando || pass) cuerpo.password = pass;

    const { ok, data } = editando
      ? await llamar(`/api/cuentas/${editando.id}`, "PUT", cuerpo)
      : await llamar("/api/cuentas", "POST", cuerpo);
    setGuardando(false);
    if (!ok) {
      setError(data?.error ?? "No se pudo guardar la credencial.");
      return;
    }
    setFormulario(null);
    router.refresh();
  }

  async function revelar(c: Cuenta) {
    const { ok, data } = await llamar(`/api/cuentas/${c.id}/revelar`, "POST");
    if (!ok) {
      alert(data?.error ?? "No se pudo revelar la contraseña.");
      return;
    }
    setCopiado(false);
    setRevelada({ servicio: c.servicio, usuario: c.usuario, password: data.password });
    router.refresh(); // actualiza el registro de accesos
  }

  async function eliminar(c: Cuenta) {
    if (!confirm(`¿Eliminar la credencial de "${c.servicio}" (${c.usuario})?\n\nEsta acción no se puede deshacer.`)) return;
    const { ok, data } = await llamar(`/api/cuentas/${c.id}`, "DELETE");
    if (!ok) alert(data?.error ?? "No se pudo eliminar.");
    router.refresh();
  }

  const editando = formulario?.cuenta ?? null;

  return (
    <>
      <PageHeader titulo="Bóveda" descripcion="Credenciales de los equipos y servicios, cifradas con AES-256. Cada consulta queda registrada.">
        {puedeEditar && (
          <button onClick={() => { setError(null); setFormulario({ cuenta: null }); }} className={btn.primary}>
            <IconoMas /> Nueva credencial
          </button>
        )}
      </PageHeader>

      <div className={cx(card, "overflow-hidden")}>
        {cuentas.length === 0 ? (
          <Vacio>Aún no hay credenciales guardadas.</Vacio>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead className="border-b border-line bg-sunken/50">
                <tr>
                  <th className={th}>Servicio</th>
                  <th className={th}>Usuario</th>
                  <th className={th}>Equipo</th>
                  <th className={th}>Responsable</th>
                  <th className={th}>Vence</th>
                  <th className={cx(th, "text-right")}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cuentas.map((c) => {
                  const est = estadoVencimiento(c.vence);
                  return (
                    <tr key={c.id} className={fila}>
                      <td className={cx(td, "font-medium")}>{c.servicio}</td>
                      <td className={cx(td, "font-mono text-[13px]")}>{c.usuario}</td>
                      <td className={td}>{c.equipo?.nombre ?? <span className="text-ink/40">—</span>}</td>
                      <td className={td}>{c.responsable?.nombre ?? <span className="text-ink/40">—</span>}</td>
                      <td className={td}>
                        {c.vence ? (
                          <span className="inline-flex items-center gap-2">
                            {fechaCorta(c.vence)}
                            {est === "vencida" && <Pildora tono="peligro">Vencida</Pildora>}
                            {est === "pronto" && <Pildora>Por vencer</Pildora>}
                          </span>
                        ) : (
                          <span className="text-ink/40">—</span>
                        )}
                      </td>
                      <td className={cx(td, "whitespace-nowrap text-right")}>
                        {puedeEditar ? (
                          <>
                            <button onClick={() => revelar(c)} className={btn.ghostAccent}>
                              Revelar
                            </button>
                            <button
                              onClick={() => { setError(null); setFormulario({ cuenta: c }); }}
                              className={btn.icon}
                              aria-label={`Editar ${c.servicio}`}
                            >
                              <Icono nombre="editar" className="h-4 w-4" />
                            </button>
                            {esAdmin && (
                              <button onClick={() => eliminar(c)} className={btn.iconDanger} aria-label={`Eliminar ${c.servicio}`}>
                                <Icono nombre="eliminar" className="h-4 w-4" />
                              </button>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-ink/45">Solo lectura</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {esAdmin && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold tracking-tight text-ink">Registro de accesos</h2>
          <div className={cx(card, "overflow-hidden")}>
            {registros.length === 0 ? (
              <Vacio>Sin actividad registrada.</Vacio>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left">
                  <thead className="border-b border-line bg-sunken/50">
                    <tr>
                      <th className={th}>Fecha</th>
                      <th className={th}>Usuario</th>
                      <th className={th}>Acción</th>
                      <th className={th}>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {registros.map((r) => (
                      <tr key={r.id} className={fila}>
                        <td className={cx(td, "whitespace-nowrap")}>
                          {new Date(r.fecha).toLocaleString("es-CO", { timeZone: "America/Bogota" })}
                        </td>
                        <td className={cx(td, "font-medium")}>{r.usuario}</td>
                        <td className={td}>{ACCIONES[r.accion] ?? r.accion}</td>
                        <td className={cx(td, "text-ink/75")}>{formatearDetalle(r.accion, r.detalle)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {formulario && (
        <Modal titulo={editando ? "Editar credencial" : "Nueva credencial"} onClose={() => setFormulario(null)}>
          <form onSubmit={guardar} autoComplete="off">
            <div className="flex flex-col gap-4">
              <label className={label}>
                Servicio o sistema
                <input name="servicio" required minLength={2} maxLength={120} defaultValue={editando?.servicio} placeholder="Ej.: SSH del switch, panel web del firewall" className={input} />
              </label>
              <label className={label}>
                Usuario
                <input name="usuario" required maxLength={160} defaultValue={editando?.usuario} autoComplete="off" className={input} />
              </label>
              <label className={label}>
                {editando ? "Nueva contraseña (opcional)" : "Contraseña"}
                <input
                  name="password"
                  type="password"
                  required={!editando}
                  maxLength={500}
                  autoComplete="new-password"
                  placeholder={editando ? "Déjala vacía para conservar la actual" : ""}
                  className={input}
                />
              </label>
              <label className={label}>
                Equipo (opcional)
                <select name="equipoId" defaultValue={editando?.equipo?.id ?? ""} className={input}>
                  <option value="">Sin equipo</option>
                  {equipos.map((e) => (
                    <option key={e.id} value={e.id}>{e.nombre}</option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Responsable (opcional)
                <select name="responsableId" defaultValue={editando?.responsable?.id ?? ""} className={input}>
                  <option value="">Sin responsable</option>
                  {responsables.map((r) => (
                    <option key={r.id} value={r.id}>{r.nombre}</option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Vencimiento (opcional)
                <input name="fechaVencimiento" type="date" defaultValue={editando?.vence ?? ""} className={input} />
              </label>
            </div>
            {error && <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}
            <BotonesModal onCancel={() => setFormulario(null)} guardando={guardando} textoGuardar={editando ? "Guardar cambios" : "Guardar credencial"} />
          </form>
        </Modal>
      )}

      {revelada && (
        <Modal titulo="Contraseña" onClose={() => setRevelada(null)}>
          <p className="mb-4 text-sm text-ink/70">
            <strong className="text-ink">{revelada.servicio}</strong> · usuario{" "}
            <span className="font-mono text-ink">{revelada.usuario}</span>
          </p>
          <div className="select-all break-all rounded-xl bg-sunken px-4 py-4 text-center font-mono text-lg font-semibold tracking-wide text-ink">
            {revelada.password}
          </div>
          <p className="mt-3 text-xs text-ink/55">
            Se ocultará sola en {restan} s. Esta consulta quedó registrada a tu nombre.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(revelada.password);
                  setCopiado(true);
                } catch {
                  setCopiado(false);
                }
              }}
              className={btn.secondary}
            >
              {copiado ? "Copiada" : "Copiar"}
            </button>
            <button onClick={() => setRevelada(null)} className={btn.primary}>
              Cerrar
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
