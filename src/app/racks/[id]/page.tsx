import { notFound } from "next/navigation";
import Link from "next/link";
import Pagina from "@/components/pagina";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { requirePageSession } from "@/lib/guard";
import RackViewer from "./rack-viewer";

export const dynamic = "force-dynamic";

export default async function RackPage({ params }: { params: { id: string } }) {
  await requirePageSession();

  const rack = await prisma.rack.findUnique({
    where: { id: params.id },
    include: {
      sala: { include: { piso: { include: { sede: true } } } },
      equipos: { where: { uInicio: { not: null } }, orderBy: { uInicio: "asc" } },
    },
  });
  if (!rack) notFound();

  return (
    <Pagina>
      <Link href="/ubicaciones" className="text-sm text-ink/60 hover:text-ink">
        Volver a ubicaciones
      </Link>
      <div className="mt-3">
        <PageHeader
          titulo={rack.nombre}
          descripcion={`${rack.sala.piso.sede.nombre}, piso ${rack.sala.piso.numero}, ${rack.sala.nombre}. ${rack.unidadesU} U.`}
        />
      </div>

      <RackViewer
        unidades={rack.unidadesU}
        equipos={rack.equipos.map((e) => ({
          id: e.id,
          nombre: e.nombre,
          tipo: e.tipo,
          estado: e.estado,
          uInicio: e.uInicio as number,
          alturaU: e.alturaU,
          direccionIp: e.direccionIp,
          marca: e.marca,
          modelo: e.modelo,
        }))}
      />
    </Pagina>
  );
}
