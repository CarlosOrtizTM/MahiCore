// Piezas visuales compartidas (sin estado): clases y componentes simples.
import { Icono, type NombreIcono } from "@/components/icons";

export function cx(...partes: (string | false | null | undefined)[]) {
  return partes.filter(Boolean).join(" ");
}

const base =
  "inline-flex items-center justify-center gap-2 font-medium transition duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50";

export const btn = {
  primary: `${base} rounded-full bg-accent px-5 py-2.5 text-sm text-white hover:brightness-110 active:brightness-95`,
  secondary: `${base} rounded-full border border-line bg-surface px-5 py-2.5 text-sm text-ink hover:bg-sunken`,
  ghost: `${base} rounded-lg px-2.5 py-1.5 text-sm text-ink/70 hover:bg-sunken hover:text-ink`,
  ghostAccent: `${base} rounded-lg px-2.5 py-1.5 text-sm text-accentink hover:bg-accent/10`,
  icon: `${base} h-8 w-8 rounded-lg text-ink/50 hover:bg-sunken hover:text-ink`,
  iconDanger: `${base} h-8 w-8 rounded-lg text-ink/50 hover:bg-danger/10 hover:text-danger`,
  ghostDanger: `${base} rounded-lg px-2.5 py-1.5 text-sm text-danger hover:bg-danger/10`,
};

export const input =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15 disabled:bg-sunken disabled:opacity-60";
export const label = "flex flex-col gap-1.5 text-sm font-medium text-ink";
export const card = "rounded-2xl border border-line bg-surface shadow-card";
export const th = "px-5 py-3 text-left text-xs font-medium text-ink/55";
export const td = "px-5 py-3.5 text-sm text-ink";
export const fila = "border-b border-line last:border-0 transition-colors hover:bg-sunken/60";

const ICONO_TITULO: Record<string, NombreIcono> = {
  Dashboard: "dashboard",
  Equipos: "equipos",
  Ubicaciones: "ubicaciones",
  Responsables: "responsables",
  Usuarios: "usuarios",
  "Bóveda": "boveda",
};

export function IconBadge({
  nombre,
  tono = "acento",
  className = "",
}: {
  nombre: NombreIcono;
  tono?: "acento" | "peligro" | "aviso" | "neutro";
  className?: string;
}) {
  const t =
    tono === "peligro" ? "bg-danger/10 text-danger" : tono === "aviso" ? "bg-warn/15 text-warn" : tono === "neutro" ? "bg-sunken text-ink/70" : "bg-accent/10 text-accentink";
  return (
    <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", t, className)}>
      <Icono nombre={nombre} className="h-5 w-5" />
    </span>
  );
}

export function PageHeader({
  titulo,
  descripcion,
  icono,
  children,
}: {
  titulo: string;
  descripcion?: string;
  icono?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-4">
        {icono ?? (ICONO_TITULO[titulo] && <IconBadge nombre={ICONO_TITULO[titulo]} className="h-12 w-12 rounded-2xl" />)}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{titulo}</h1>
          {descripcion && <p className="mt-1 text-sm text-ink/60">{descripcion}</p>}
        </div>
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

const ESTADOS: Record<string, { clase: string; punto: string }> = {
  activo: { clase: "bg-accent/10 text-accentink", punto: "bg-accent" },
  mantenimiento: { clase: "bg-warn/15 text-warn", punto: "bg-warn" },
  baja: { clase: "bg-danger/10 text-danger", punto: "bg-danger" },
};

export function EstadoBadge({ estado }: { estado: string }) {
  const e = ESTADOS[estado] ?? { clase: "bg-sunken text-ink/70", punto: "bg-ink/40" };
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", e.clase)}>
      <span className={cx("h-1.5 w-1.5 rounded-full", e.punto)} />
      {estado}
    </span>
  );
}

export function Pildora({ children, tono = "neutro" }: { children: React.ReactNode; tono?: "neutro" | "acento" | "peligro" }) {
  const t =
    tono === "acento" ? "bg-accent/10 text-accentink" : tono === "peligro" ? "bg-danger/10 text-danger" : "bg-sunken text-ink/70";
  return <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium", t)}>{children}</span>;
}

export function Vacio({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-14 text-center text-sm text-ink/55">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sunken text-ink/45">
        <Icono nombre="vacio" className="h-6 w-6" />
      </span>
      {children}
    </div>
  );
}

export function IconoMas({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden>
      <path d="M10 4v12M4 10h12" />
    </svg>
  );
}

// Compatibilidad con los formularios anteriores
export const estiloInput = input;
export const estiloLabel = label;
