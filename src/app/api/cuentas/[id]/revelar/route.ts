import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/guard";
import { prismaError } from "@/lib/api";
import { ClaveNoConfigurada, descifrar } from "@/lib/crypto";
import { sinConfigurar } from "@/lib/cuentas";

// POST /api/cuentas/:id/revelar — editor o administrador.
// Es POST (no GET) a propósito: no se cachea ni queda en el historial del navegador,
// y cada revelación deja una fila en AccesoLog (quién y cuándo, nunca la contraseña).
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole("editor");
  if (!auth.ok) return auth.response;

  const cuenta = await prisma.cuenta.findUnique({
    where: { id: params.id },
    select: { id: true, servicio: true, usuario: true, passwordReferencia: true, passwordEsBoveda: true },
  });
  if (!cuenta) return NextResponse.json({ error: "Credencial no encontrada" }, { status: 404 });
  if (cuenta.passwordEsBoveda) {
    return NextResponse.json({ error: "Esta credencial está en un gestor externo, no en MahiCore." }, { status: 409 });
  }

  let password: string;
  try {
    password = descifrar(cuenta.passwordReferencia);
  } catch (e) {
    if (e instanceof ClaveNoConfigurada) return sinConfigurar();
    console.error("No se pudo descifrar la credencial", cuenta.id);
    return NextResponse.json(
      { error: "No se pudo descifrar: la clave del servidor cambió o el dato fue alterado." },
      { status: 500 },
    );
  }

  try {
    await prisma.accesoLog.create({
      data: {
        usuario: auth.user.name,
        accion: "cuenta.revelar",
        cuentaId: cuenta.id,
        detalle: { servicio: cuenta.servicio, usuario: cuenta.usuario },
      },
    });
  } catch (e) {
    // Si no se puede auditar, no se entrega la contraseña.
    return prismaError(e);
  }

  return NextResponse.json({ password }, { headers: { "Cache-Control": "no-store" } });
}
