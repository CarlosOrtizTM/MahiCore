"use client";

import { useEffect } from "react";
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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fade items-center justify-center bg-ink/40 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="max-h-[90vh] w-full max-w-md animate-pop overflow-y-auto rounded-2xl border border-line bg-surface p-6 shadow-2xl"
      >
        <h2 className="mb-5 text-lg font-semibold tracking-tight text-ink">{titulo}</h2>
        {children}
      </div>
    </div>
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
