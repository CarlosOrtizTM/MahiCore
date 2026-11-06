"use client";

import { signOut } from "next-auth/react";
import { btn } from "@/components/ui";

export default function SalirButton() {
  return (
    <button onClick={() => signOut({ callbackUrl: "/login" })} className={btn.ghost} title="Cerrar sesión">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
      </svg>
      <span className="hidden sm:inline">Salir</span>
    </button>
  );
}
