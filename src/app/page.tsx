import Link from "next/link";
import Pagina from "@/components/pagina";
import CountUp from "@/components/count-up";
import { Icono, type NombreIcono } from "@/components/icons";
import { IconBadge, PageHeader, Vacio, btn, card, cx } from "@/components/ui";
import { prisma } from "@/lib/db";
import { requirePageSession } from "@/lib/guard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { user } = await requirePageSession();

  const [activos, mantenimiento, baja, sedes, racks, puertos, enlaces] = await Promise.all([
    prisma.equipo.count({ where: { estado: "activo" } }),
    prisma.equipo.count({ where: { estado: "mantenimiento" } }),
    prisma.equipo.count({ where: { estado: "baja" } }),
    prisma.sede.count(),
    prisma.rack.findMany({
      orderBy: { nombre: "asc" },
      include: {
        sala: { include: { piso: { include: { sede: true } } } },
        equipos: { where: { uInicio: { not: null } }, select: { alturaU: true } },
      },
    }),
    prisma.puerto.count(),
    prisma.enlace.count({ where: { activo: true } }),
  ]);

  const total = activos + mantenimiento + baja;
  const segmentos = [
    { nombre: "Activos", valor: activos, barra: "bg-accent", punto: "bg-accent" },
    { nombre: "En mantenimiento", valor: mantenimiento, barra: "bg-warn", punto: "bg-warn" },
    { nombre: "De baja", valor: baja, barra: "bg-danger", punto: "bg-danger" },
  ];

  const resumen: { nombre: string; valor: number; icono: NombreIcono; href: string }[] = [
    { nombre: "Sedes", valor: sedes, icono: "sedes", href: "/ubicaciones" },
    { nombre: "Racks", valor: racks.length, icono: "rack", href: "/ubicaciones" },
    { nombre: "Puertos", valor: puertos, icono: "puertos", href: "/equipos" },
    { nombre: "Enlaces activos", valor: enlaces, icono: "enlaces", href: "/equipos" },
  ];

  return (
    <Pagina>
      <PageHeader titulo="Dashboard" descripcion={`Hola, ${user.name}. Así está tu infraestructura hoy.`} />

      <div className="grid gap-4 lg:grid-cols-3">
        <section
          className={cx(card, "reveal relative overflow-hidden p-6 sm:p-8 lg:col-span-2")}
          style={{ "--i": 0 } as React.CSSProperties}
        >
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent/15 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <IconBadge nombre="equipos" />
            <p className="text-sm font-medium text-ink/60">Equipos registrados</p>
          </div>
          <p className="relative mt-4 text-6xl font-semibold tabular-nums tracking-tight text-ink sm:text-7xl">
            <CountUp value={total} />
          </p>

          <div
            className="relative mt-8 flex h-3 w-full overflow-hidden rounded-full bg-sunken"
            role="img"
            aria-label={`${activos} activos, ${mantenimiento} en mantenimiento, ${baja} de baja`}
          >
            {total > 0 &&
              segmentos.map(
                (s) =>
                  s.valor > 0 && (
                    <div
                      key={s.nombre}
                      className={cx(s.barra, "origin-left animate-grow")}
                      style={{ width: `${(s.valor / total) * 100}%` }}
                    />
                  ),
              )}
          </div>

          <dl className="relative mt-5 grid grid-cols-3 gap-4">
            {segmentos.map((s) => (
              <div key={s.nombre}>
                <dt className="flex items-center gap-2 text-sm text-ink/60">
                  <span className={cx("h-2 w-2 rounded-full", s.punto)} />
                  {s.nombre}
                </dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums text-ink">
                  <CountUp value={s.valor} />
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="grid grid-cols-2 gap-4">
          {resumen.map((r, i) => (
            <Link
              key={r.nombre}
              href={r.href}
              className={cx(card, "card-hover reveal group flex flex-col justify-between p-5")}
              style={{ "--i": i + 1 } as React.CSSProperties}
            >
              <div className="flex items-start justify-between">
                <IconBadge nombre={r.icono} />
                <Icono nombre="flecha" className="h-4 w-4 -translate-x-1 text-ink/30 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
              </div>
              <div className="mt-5">
                <p className="text-3xl font-semibold tabular-nums tracking-tight text-ink">
                  <CountUp value={r.valor} />
                </p>
                <p className="mt-0.5 text-sm text-ink/60">{r.nombre}</p>
              </div>
            </Link>
          ))}
        </section>
      </div>

      <section className="reveal mt-10" style={{ "--i": 5 } as React.CSSProperties}>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-ink">Racks</h2>
          <Link href="/ubicaciones" className={btn.ghostAccent}>
            Gestionar ubicaciones
          </Link>
        </div>

        <div className={cx(card, "overflow-hidden")}>
          {racks.length === 0 ? (
            <Vacio>Aún no hay racks. Crea una sede, un piso y una sala en Ubicaciones para empezar.</Vacio>
          ) : (
            <ul>
              {racks.map((r) => {
                const usadas = r.equipos.reduce((a, e) => a + e.alturaU, 0);
                const pct = Math.min(100, Math.round((usadas / r.unidadesU) * 100));
                return (
                  <li
                    key={r.id}
                    className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line px-5 py-4 transition-colors last:border-0 hover:bg-sunken/60"
                  >
                    <IconBadge nombre="rack" tono={pct >= 85 ? "peligro" : pct >= 60 ? "aviso" : "acento"} />
                    <div className="min-w-[160px] flex-1">
                      <p className="text-sm font-medium text-ink">{r.nombre}</p>
                      <p className="text-xs text-ink/55">
                        {r.sala.piso.sede.nombre}, piso {r.sala.piso.numero}, {r.sala.nombre}
                      </p>
                    </div>
                    <div className="flex w-full items-center gap-3 sm:w-64">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-sunken">
                        <div
                          className={cx("h-full origin-left animate-grow rounded-full", pct >= 85 ? "bg-danger" : pct >= 60 ? "bg-warn" : "bg-accent")}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-20 text-right text-xs tabular-nums text-ink/60">
                        {usadas} de {r.unidadesU} U
                      </span>
                    </div>
                    <Link href={`/racks/${r.id}`} className={btn.secondary}>
                      Ver rack
                      <Icono nombre="flecha" className="h-4 w-4" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </Pagina>
  );
}
