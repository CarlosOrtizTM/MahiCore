"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

type Enlace = { href: string; texto: string; tambien?: string[] };

export default function NavLinks({ admin }: { admin: boolean }) {
  const pathname = usePathname();
  const enlaces: Enlace[] = [
    { href: "/", texto: "Dashboard" },
    { href: "/equipos", texto: "Equipos" },
    { href: "/ubicaciones", texto: "Ubicaciones", tambien: ["/racks"] },
    { href: "/responsables", texto: "Responsables" },
    ...(admin ? [{ href: "/usuarios", texto: "Usuarios" }] : []),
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
            "whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition-colors",
            activo(e) ? "bg-ink text-canvas font-medium" : "text-ink/65 hover:bg-sunken hover:text-ink",
          )}
        >
          {e.texto}
        </Link>
      ))}
    </nav>
  );
}
