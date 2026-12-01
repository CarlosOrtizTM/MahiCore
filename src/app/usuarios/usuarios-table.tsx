"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Modal, { BotonesModal } from "@/components/modal";
import { IconoMas, PageHeader, Pildora, btn, card, cx, fila, input, label, td, th } from "@/components/ui";

type Rol = "lector" | "editor" | "administrador";
type Usuario = {
  id: string;
  username: string;
  role: Rol;
  activo: boolean;
  cambioPendiente: boolean;
  bloqueado: boolean;
};

const ROLES: Rol[] = ["lector", "editor", "administrador"];

export default function UsuariosTable({ usuarios, yoId }: { usuarios: Usuario[]; yoId: string }) {
  const router = useRouter();
  const [nuevo, setNuevo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [credencial, setCredencial] = useState<{ username: string; password: string } | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function llamar(url: string, method: string, body?: unknown) {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, data };
  }

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    const f = new FormData(e.currentTarget);
    const { ok, data } = await llamar("/api/usuarios", "POST", {
      username: String(f.get("username") ?? ""),
      role: String(f.get("role") ?? "lector"),
    });
    setGuardando(false);
    if (!ok) {
      setError(data?.error ?? "No se pudo crear el usuario.");
      return;
    }
    setNuevo(false);
    setCopiado(false);
    setCredencial({ username: data.usuario.username, password: data.passwordTemporal });
    router.refresh();
  }

  async function cambiarRol(u: Usuario, role: string) {
    const { ok, data } = await llamar(`/api/usuarios/${u.id}`, "PUT", { role });
    if (!ok) alert(data?.error ?? "No se pudo cambiar el rol.");
    router.refresh();
  }

  async function alternarActivo(u: Usuario) {
    const accion = u.activo ? "desactivar" : "activar";
    if (!confirm(`¿Quieres ${accion} la cuenta "${u.username}"?`)) return;
    const { ok, data } = await llamar(`/api/usuarios/${u.id}`, "PUT", { activo: !u.activo });
    if (!ok) alert(data?.error ?? "No se pudo actualizar.");
    router.refresh();
  }

  async function restablecer(u: Usuario) {
    if (!confirm(`¿Restablecer la contraseña de "${u.username}"?\n\nSe generará una contraseña temporal y deberá cambiarla al ingresar.`)) return;
    const { ok, data } = await llamar(`/api/usuarios/${u.id}/restablecer`, "POST");
    if (!ok) {
      alert(data?.error ?? "No se pudo restablecer.");
      return;
    }
    setCopiado(false);
    setCredencial({ username: data.username, password: data.passwordTemporal });
    router.refresh();
  }

  return (
    <>
      <PageHeader titulo="Usuarios" descripcion="Quién puede entrar a MahiCore y qué puede hacer.">
        <button onClick={() => { setError(null); setNuevo(true); }} className={btn.primary}>
          <IconoMas /> Nuevo usuario
        </button>
      </PageHeader>

      <div className={cx(card, "overflow-hidden")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-line bg-sunken/50">
              <tr>
                <th className={th}>Usuario</th>
                <th className={th}>Rol</th>
                <th className={th}>Estado</th>
                <th className={cx(th, "text-right")}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => {
                const soyYo = u.id === yoId;
                return (
                  <tr key={u.id} className={fila}>
                    <td className={td}>
                      <span className="font-medium">{u.username}</span>
                      {soyYo && <span className="ml-2 text-xs text-ink/50">tú</span>}
                    </td>
                    <td className={td}>
                      <select
                        value={u.role}
                        disabled={soyYo}
                        onChange={(e) => cambiarRol(u, e.target.value)}
                        aria-label={`Rol de ${u.username}`}
                        title={soyYo ? "No puedes cambiar tu propio rol" : undefined}
                        className={cx(input, "w-auto min-w-[150px] py-1.5")}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                    <td className={td}>
                      <div className="flex flex-wrap gap-1.5">
                        <Pildora tono={u.activo ? "acento" : "peligro"}>{u.activo ? "Activo" : "Desactivado"}</Pildora>
                        {u.cambioPendiente && <Pildora>Debe cambiar su contraseña</Pildora>}
                        {u.bloqueado && <Pildora tono="peligro">Bloqueado</Pildora>}
                      </div>
                    </td>
                    <td className={cx(td, "whitespace-nowrap text-right")}>
                      <button onClick={() => restablecer(u)} className={btn.ghostAccent}>
                        Restablecer contraseña
                      </button>
                      {soyYo && (
                        <span className="ml-2 text-xs text-ink/50">No puedes cambiar tu propio rol ni desactivarte</span>
                      )}
                      {!soyYo && (
                        <button onClick={() => alternarActivo(u)} className={u.activo ? btn.ghostDanger : btn.ghostAccent}>
                          {u.activo ? "Desactivar" : "Activar"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {nuevo && (
        <Modal titulo="Nuevo usuario" onClose={() => setNuevo(false)}>
          <form onSubmit={crear}>
            <div className="flex flex-col gap-4">
              <label className={label}>
                Usuario
                <input name="username" required minLength={3} maxLength={40} className={input} />
              </label>
              <label className={label}>
                Rol
                <select name="role" defaultValue="lector" className={input}>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </label>
              <p className="text-xs text-ink/55">Se generará una contraseña temporal que verás una sola vez.</p>
            </div>
            {error && <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}
            <BotonesModal onCancel={() => setNuevo(false)} guardando={guardando} textoGuardar="Crear usuario" />
          </form>
        </Modal>
      )}

      {credencial && (
        <Modal titulo="Contraseña temporal" onClose={() => setCredencial(null)}>
          <p className="mb-4 text-sm text-ink/70">
            Entrégasela a <strong className="text-ink">{credencial.username}</strong>. Se muestra una sola vez y deberá
            cambiarla al ingresar.
          </p>
          <div className="select-all rounded-xl bg-sunken px-4 py-4 text-center font-mono text-xl font-semibold tracking-wider text-ink">
            {credencial.password}
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(credencial.password);
                  setCopiado(true);
                } catch {
                  setCopiado(false);
                }
              }}
              className={btn.secondary}
            >
              {copiado ? "Copiada" : "Copiar"}
            </button>
            <button onClick={() => setCredencial(null)} className={btn.primary}>
              Listo
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
