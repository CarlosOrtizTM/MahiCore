"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { btn, input, label } from "@/components/ui";

export default function CambiarPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const form = new FormData(e.currentTarget);
    const nueva = String(form.get("nueva") ?? "");
    if (nueva !== String(form.get("confirmar") ?? "")) {
      setError("Las contraseñas nuevas no coinciden.");
      return;
    }

    setCargando(true);
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actual: String(form.get("actual") ?? ""), nueva }),
    });
    setCargando(false);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "No se pudo cambiar la contraseña.");
      return;
    }
    // El JWT actual conserva cambioPendiente=true: se cierra sesión y se vuelve a entrar.
    await signOut({ callbackUrl: "/login" });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className={label}>
        Contraseña actual
        <input name="actual" type="password" autoComplete="current-password" required className={input} />
      </label>
      <label className={label}>
        Contraseña nueva
        <input name="nueva" type="password" autoComplete="new-password" minLength={10} required className={input} />
        <span className="text-xs font-normal text-ink/55">Mínimo 10 caracteres.</span>
      </label>
      <label className={label}>
        Confirmar contraseña nueva
        <input name="confirmar" type="password" autoComplete="new-password" minLength={10} required className={input} />
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}

      <button type="submit" disabled={cargando} className={`${btn.primary} mt-2 w-full py-3`}>
        {cargando ? "Guardando..." : "Guardar y volver a ingresar"}
      </button>
    </form>
  );
}
