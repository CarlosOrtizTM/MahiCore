import Logo from "@/components/logo";
import ThemeToggle from "@/components/theme-toggle";
import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <main
      className="relative grid min-h-screen place-items-center bg-cover bg-center p-4"
      style={{ backgroundImage: "url('/login-bg.jpg')" }}
    >
      <div className="absolute inset-0 bg-mahiDark/65" />

      <div className="absolute right-4 top-4 z-10 rounded-full bg-surface/80 backdrop-blur">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-sm animate-rise rounded-3xl border border-line bg-surface/90 p-8 shadow-2xl backdrop-blur-xl">
        <Logo className="mx-auto mb-7 h-auto w-36" />
        <h1 className="text-center text-2xl font-semibold tracking-tight text-ink">Bienvenido</h1>
        <p className="mb-7 mt-1 text-center text-sm text-ink/60">Ingresa con tu usuario para gestionar la infraestructura.</p>
        <LoginForm />
      </div>
    </main>
  );
}
