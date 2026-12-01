"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { btn, input, label } from "@/components/ui";

export default function Modal({
  titulo,
  onClose,
  children,
}: {
  titulo: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  // Se dibuja en <body>: dentro de un elemento con transform/animación, "fixed" se
  // posicionaría respecto a ese elemento y no respecto a la ventana.
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Evita que la página de fondo se desplace mientras el diálogo está abierto.
  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, []);

  if (!montado) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex animate-fade items-center justify-center bg-ink/40 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="relative max-h-[90vh] w-full max-w-md animate-pop overflow-y-auto rounded-2xl border border-line bg-surface p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          title="Cerrar"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-lg leading-none text-ink/55 transition-colors hover:bg-sunken hover:text-ink"
        >
          ×
        </button>
        <h2 className="mb-5 pr-8 text-lg font-semibold tracking-tight text-ink">{titulo}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export const estiloInput = input;
export const estiloLabel = label;

export function BotonesModal({
  onCancel,
  guardando,
  textoGuardar = "Guardar",
}: {
  onCancel: () => void;
  guardando: boolean;
  textoGuardar?: string;
}) {
  return (
    <div className="mt-6 flex justify-end gap-2">
      <button type="button" onClick={onCancel} className={btn.secondary}>
        Cancelar
      </button>
      <button type="submit" disabled={guardando} className={btn.primary}>
        {guardando ? "Guardando..." : textoGuardar}
      </button>
    </div>
  );
}
