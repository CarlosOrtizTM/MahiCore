"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";
import { Icono, type NombreIcono } from "@/components/icons";

type Enlace = { href: string; texto: string; icono: NombreIcono; tambien?: string[] };

export default function NavLinks({ admin }: { admin: boolean }) {
  const pathname = usePathname();
  const enlaces: Enlace[] = [
    { href: "/", texto: "Dashboard", icono: "dashboard" },
    { href: "/equipos", texto: "Equipos", icono: "equipos" },
    { href: "/ubicaciones", texto: "Ubicaciones", icono: "ubicaciones", tambien: ["/racks"] },
    { href: "/responsables", texto: "Responsables", icono: "responsables" },
    { href: "/boveda", texto: "Bóveda", icono: "boveda" },
    ...(admin ? [{ href: "/usuarios", texto: "Usuarios", icono: "usuarios" as const }] : []),
  ];

  const activo = (e: Enlace) =>
    e.href === "/"
      ? pathname === "/"
      : [e.href, ...(e.tambien ?? [])].some((p) => pathname === p || pathname.startsWith(p + "/"));

  return (
    <nav className="flex items-center gap-1" aria-label="Principal">
      {enlaces.map((e) => (
        <Link
          key={e.href}
          href={e.href}
          aria-current={activo(e) ? "page" : undefined}
          className={cx(
            "inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition-colors",
            activo(e) ? "bg-ink text-canvas font-medium" : "text-ink/65 hover:bg-sunken hover:text-ink",
          )}
        >
          <Icono nombre={e.icono} className="h-4 w-4" />
          {e.texto}
        </Link>
      ))}
    </nav>
  );
}
