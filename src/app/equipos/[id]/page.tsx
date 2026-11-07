import { notFound } from "next/navigation";
import { EquipoIcono, etiquetaTipo } from "@/components/equipo-icono";
import Link from "next/link";
import Pagina from "@/components/pagina";
import { EstadoBadge, PageHeader, card, cx } from "@/components/ui";
import { prisma } from "@/lib/db";
import { requirePageSession } from "@/lib/guard";
import PuertosTable from "./puertos-table";

export const dynamic = "force-dynamic";

export default async function EquipoDetallePage({ params }: { params: { id: string } }) {
  const session = await requirePageSession();

  const equipo = await prisma.equipo.findUnique({
    where: { id: params.id },
    include: {
      sala: true,
      rack: true,
      responsable: true,
      puertos: {
        orderBy: { numero: "asc" },
        include: {
          enlacesComoA: {
            where: { activo: true },
            include: { puertoB: { include: { equipo: true } } },
          },
          enlacesComoB: {
            where: { activo: true },
            include: { puertoA: { include: { equipo: true } } },
          },
        },
      },
    },
  });
  if (!equipo) notFound();

  const otros = await prisma.equipo.findMany({
    where: { id: { not: equipo.id } },
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true, tipo: true },
  });

  const puertos = equipo.puertos.map((p) => {
    const a = p.enlacesComoA[0];
    const b = p.enlacesComoB[0];
    const destino = a
      ? { enlaceId: a.id, medio: a.medio, etiquetaCable: a.etiqueta, equipo: a.puertoB.equipo.nombre, equipoId: a.puertoB.equipo.id, puerto: a.puertoB.numero, etiquetaPuerto: a.puertoB.etiqueta }
      : b
        ? { enlaceId: b.id, medio: b.medio, etiquetaCable: b.etiqueta, equipo: b.puertoA.equipo.nombre, equipoId: b.puertoA.equipo.id, puerto: b.puertoA.numero, etiquetaPuerto: b.puertoA.etiqueta }
        : null;
    return { id: p.id, numero: p.numero, tipo: p.tipo, vlan: p.vlan, etiqueta: p.etiqueta, destino };
  });

  const dato = (k: string, v: string | null, mono = false) => (
    <div>
      <dt className="text-xs text-ink/55">{k}</dt>
      <dd className={cx("mt-1 text-sm text-ink", mono && "font-mono text-[13px]")}>{v || "—"}</dd>
    </div>
  );

  return (
    <Pagina>
      <Link href="/equipos" className="text-sm text-ink/60 hover:text-ink">
        Volver a equipos
      </Link>
      <div className="mt-3">
        <PageHeader titulo={equipo.nombre} icono={<EquipoIcono tipo={equipo.tipo} className="h-12 w-12 rounded-2xl" />}>
          <EstadoBadge estado={equipo.estado} />
        </PageHeader>
      </div>

      <dl className={cx(card, "mb-8 grid grid-cols-2 gap-x-6 gap-y-5 p-6 md:grid-cols-4")}>
        {dato("Tipo", etiquetaTipo(equipo.tipo))}
        {dato("Dirección IP", equipo.direccionIp, true)}
        {dato("Servidores DNS", equipo.dns, true)}
        {dato("Sala", equipo.sala.nombre)}
        {dato("Rack y unidad", equipo.rack ? `${equipo.rack.nombre}${equipo.uInicio ? `, U${equipo.uInicio}` : ""}` : null)}
        {dato("Marca y modelo", [equipo.marca, equipo.modelo].filter(Boolean).join(" ") || null)}
        {dato("Responsable", equipo.responsable?.nombre ?? null)}
        {dato("Descripción", equipo.descripcion)}
      </dl>

      <PuertosTable puertos={puertos} otrosEquipos={otros} rol={session.user.role} />
    </Pagina>
  );
}
