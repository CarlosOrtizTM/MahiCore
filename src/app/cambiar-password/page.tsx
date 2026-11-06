import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import ThemeToggle from "@/components/theme-toggle";
import CambiarPasswordForm from "./form";

export default async function CambiarPasswordPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm rounded-3xl border border-line bg-surface p-8 shadow-card">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Crea tu contraseña</h1>
        <p className="mb-7 mt-1 text-sm text-ink/60">
          Por seguridad, define una contraseña nueva antes de continuar.
        </p>
        <CambiarPasswordForm />
      </div>
    </main>
  );
}
