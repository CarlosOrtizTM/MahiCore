"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { btn, input, label } from "@/components/ui";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setCargando(true);

    const form = new FormData(e.currentTarget);
    const res = await signIn("credentials", {
      username: String(form.get("username") ?? ""),
      password: String(form.get("password") ?? ""),
      redirect: false,
    });

    setCargando(false);

    if (res?.error === "BLOQUEADO") {
      setError("Cuenta bloqueada temporalmente. Intenta de nuevo en 15 minutos.");
      return;
    }
    if (!res || res.error) {
      setError("Usuario o contraseña incorrectos.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className={label}>
        Usuario
        <input name="username" type="text" autoComplete="username" required className={input} />
      </label>

      <label className={label}>
        Contraseña
        <input name="password" type="password" autoComplete="current-password" required className={input} />
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}

      <button type="submit" disabled={cargando} className={`${btn.primary} mt-2 w-full py-3`}>
        {cargando ? "Verificando..." : "Ingresar"}
      </button>
    </form>
  );
}
