import Pagina from "@/components/pagina";
import { prisma } from "@/lib/db";
import { requirePageSession } from "@/lib/guard";
import { cuentaSelect } from "@/lib/cuentas";
import BovedaPanel from "./boveda-panel";

export const dynamic = "force-dynamic";

export default async function BovedaPage() {
  const { user } = await requirePageSession();
  const admin = user.role === "administrador";

  const [cuentas, equipos, responsables, registros] = await Promise.all([
    prisma.cuenta.findMany({ orderBy: { servicio: "asc" }, select: cuentaSelect }),
    prisma.equipo.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
    prisma.responsable.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
    admin ? prisma.accesoLog.findMany({ orderBy: { fecha: "desc" }, take: 30 }) : Promise.resolve([]),
  ]);

  return (
    <Pagina>
      <BovedaPanel
        rol={user.role}
        equipos={equipos}
        responsables={responsables}
        cuentas={cuentas.map((c) => ({
          id: c.id,
          servicio: c.servicio,
          usuario: c.usuario,
          vence: c.fechaVencimiento ? c.fechaVencimiento.toISOString().slice(0, 10) : null,
          equipo: c.equipo,
          responsable: c.responsable,
        }))}
        registros={registros.map((r) => ({
          id: r.id,
          fecha: r.fecha.toISOString(),
          usuario: r.usuario,
          accion: r.accion,
          detalle: r.detalle && typeof r.detalle === "object" && !Array.isArray(r.detalle) ? (r.detalle as Record<string, unknown>) : null,
        }))}
      />
    </Pagina>
  );
}
