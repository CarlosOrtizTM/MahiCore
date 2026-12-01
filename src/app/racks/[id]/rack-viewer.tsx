"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { btn, card, cx } from "@/components/ui";
import { COLOR_ESTADO, TEXTO_ESTADO, type EquipoRack } from "./rack-scene";

const Escena = dynamic(() => import("./rack-scene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-ink/55">Cargando vista 3D...</div>
  ),
});

const U_PX = 22;
const NOMBRE_ESTADO: Record<string, string> = {
  activo: "Activo",
  mantenimiento: "En mantenimiento",
  baja: "De baja",
};

// Sigue el tema de la página (clase "dark" en <html>) para que la escena 3D combine con él.
function useOscuro() {
  const [oscuro, setOscuro] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setOscuro(el.classList.contains("dark"));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return oscuro;
}

export default function RackViewer({
  unidades,
  equipos,
}: {
  unidades: number;
  equipos: EquipoRack[];
}) {
  const oscuro = useOscuro();
  const [vista, setVista] = useState<"3d" | "2d">("3d");
  // Marca de inicio para medir el tiempo hasta el primer fotograma (ver MedidorRender).
  useEffect(() => {
    if (vista === "3d") performance.mark("mahicore-rack-inicio");
  }, [vista]);
  const [seleccionId, setSeleccionId] = useState<string | null>(null);
  const sel = equipos.find((e) => e.id === seleccionId) ?? null;
  const ocupadas = equipos.reduce((a, e) => a + e.alturaU, 0);

  const tab = (v: "3d" | "2d", texto: string) => (
    <button
      onClick={() => setVista(v)}
      aria-pressed={vista === v}
      className={cx(
        "rounded-full px-4 py-1.5 text-sm transition-colors",
        vista === v ? "bg-ink font-medium text-canvas" : "text-ink/65 hover:text-ink",
      )}
    >
      {texto}
    </button>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-line bg-surface p-1">
            {tab("3d", "Vista 3D")}
            {tab("2d", "Vista 2D")}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/65">
            {Object.entries(COLOR_ESTADO).map(([k, c]) => (
              <li key={k} className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                {NOMBRE_ESTADO[k] ?? k}
              </li>
            ))}
          </ul>
        </div>

        {vista === "3d" ? (
          <>
            <div className="h-[640px] overflow-hidden rounded-2xl border border-line bg-sunken">
              <Escena unidades={unidades} equipos={equipos} seleccionId={seleccionId} onSelect={setSeleccionId} oscuro={oscuro} />
            </div>
            <p className="mt-2.5 text-xs text-ink/55">
              Arrastra para rotar, usa la rueda para acercar y haz clic en un equipo para ver sus datos.
            </p>
          </>
        ) : (
          <div className={cx(card, "overflow-auto p-6")}>
            <div className="mx-auto flex w-[420px] max-w-full">
              <div className="flex flex-col-reverse pr-2">
                {Array.from({ length: unidades }, (_, i) => (
                  <div
                    key={i}
                    style={{ height: U_PX }}
                    className="flex w-8 items-center justify-end text-[10px] tabular-nums text-ink/50"
                  >
                    {i + 1}
                  </div>
                ))}
              </div>
              <div
                className="relative flex-1 overflow-hidden rounded-lg border-2 border-ink/80 bg-sunken"
                style={{ height: unidades * U_PX }}
              >
                {Array.from({ length: unidades }, (_, i) => (
                  <div
                    key={i}
                    className="absolute left-0 right-0 border-b border-line"
                    style={{ bottom: i * U_PX, height: U_PX }}
                  />
                ))}
                {equipos.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => setSeleccionId(e.id)}
                    className={cx(
                      "absolute left-1 right-1 overflow-hidden rounded-md px-2.5 text-left text-xs font-semibold transition-shadow",
                      e.id === seleccionId && "ring-2 ring-ink",
                    )}
                    style={{
                      bottom: (e.uInicio - 1) * U_PX + 1,
                      height: e.alturaU * U_PX - 2,
                      background: COLOR_ESTADO[e.estado] ?? "#888",
                      color: TEXTO_ESTADO[e.estado] ?? "#fff",
                    }}
                    title={`${e.nombre}, U${e.uInicio}`}
                  >
                    {e.nombre} <span className="font-normal opacity-80">{e.tipo}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <aside className={cx(card, "h-fit p-6 lg:sticky lg:top-24")}>
        {sel ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight text-ink">{sel.nombre}</h2>
              <span
                className="mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: COLOR_ESTADO[sel.estado] }}
                title={NOMBRE_ESTADO[sel.estado]}
              />
            </div>
            <dl className="mt-4 flex flex-col gap-3.5 text-sm">
              <div>
                <dt className="text-xs text-ink/55">Tipo</dt>
                <dd className="mt-0.5 capitalize text-ink">{sel.tipo}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink/55">Estado</dt>
                <dd className="mt-0.5 text-ink">{NOMBRE_ESTADO[sel.estado] ?? sel.estado}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink/55">Unidades</dt>
                <dd className="mt-0.5 text-ink">
                  U{sel.uInicio}
                  {sel.alturaU > 1 ? `–U${sel.uInicio + sel.alturaU - 1}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink/55">Dirección IP</dt>
                <dd className="mt-0.5 font-mono text-[13px] text-ink">{sel.direccionIp ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink/55">Marca y modelo</dt>
                <dd className="mt-0.5 text-ink">{[sel.marca, sel.modelo].filter(Boolean).join(" ") || "—"}</dd>
              </div>
            </dl>
            <Link href={`/equipos/${sel.id}`} className={cx(btn.secondary, "mt-6 w-full")}>
              Ver puertos y conexiones
            </Link>
          </>
        ) : (
          <p className="text-sm text-ink/55">Selecciona un equipo del rack para ver sus datos.</p>
        )}

        <div className="mt-6 border-t border-line pt-4">
          <div className="mb-2 flex justify-between text-xs text-ink/60">
            <span>{equipos.length} {equipos.length === 1 ? "equipo" : "equipos"}</span>
            <span className="tabular-nums">{ocupadas} de {unidades} U</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-sunken">
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (ocupadas / unidades) * 100)}%` }} />
          </div>
        </div>
      </aside>
    </div>
  );
}
