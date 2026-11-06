import Logo from "@/components/logo";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import NavLinks from "./nav-links";
import SalirButton from "./salir-button";
import ThemeToggle from "./theme-toggle";

export default async function Navbar() {
  const session = await getServerSession(authOptions);
  const admin = session?.user?.role === "administrador";
  const nombre = session?.user?.name ?? "";

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center" aria-label="Ir al dashboard">
          <Logo className="h-8 w-auto" />
        </Link>

        <div className="order-last w-full overflow-x-auto md:order-none md:w-auto">
          <NavLinks admin={admin} />
        </div>

        <div className="flex items-center gap-1.5">
          {session?.user && (
            <div className="mr-1 flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-sm font-semibold text-accentink">
                {nombre.charAt(0).toUpperCase()}
              </span>
              <span className="hidden leading-tight lg:block">
                <span className="block max-w-[160px] truncate text-sm font-medium text-ink">{nombre}</span>
                <span className="block text-xs text-ink/55">{session.user.role}</span>
              </span>
            </div>
          )}
          <ThemeToggle />
          <SalirButton />
        </div>
      </div>
    </header>
  );
}
