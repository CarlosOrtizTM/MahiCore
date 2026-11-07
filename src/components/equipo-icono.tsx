import { Icono, type NombreIcono } from "@/components/icons";
import { cx } from "@/components/ui";

export const ETIQUETA_TIPO: Record<string, string> = {
  switch: "Switch",
  router: "Router",
  firewall: "Firewall",
  camara: "Cámara",
  access_point: "Access point",
  servidor: "Servidor",
  patch_panel: "Patch panel",
  otro: "Otro",
};

export const etiquetaTipo = (tipo: string) => ETIQUETA_TIPO[tipo] ?? tipo;

const icono = (tipo: string): NombreIcono =>
  (ETIQUETA_TIPO[tipo] ? `eq_${tipo}` : "eq_otro") as NombreIcono;

/** Icono del tipo de equipo dentro de un recuadro suave. */
export function EquipoIcono({ tipo, className = "" }: { tipo: string; className?: string }) {
  return (
    <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accentink", className)}>
      <Icono nombre={icono(tipo)} className="h-[55%] w-[55%]" />
    </span>
  );
}

/** Solo el trazo, para usarlo dentro de otros botones. */
export function TipoGlifo({ tipo, className = "h-6 w-6" }: { tipo: string; className?: string }) {
  return <Icono nombre={icono(tipo)} className={className} />;
}
