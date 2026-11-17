import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/guard";
import { cuentaSchema } from "@/lib/validators";
import { badRequest, prismaError } from "@/lib/api";
import { ClaveNoConfigurada, cifrar } from "@/lib/crypto";
import { cuentaSelect, sinConfigurar } from "@/lib/cuentas";

// GET /api/cuentas — cualquier rol autenticado; sin contraseñas
export async function GET() {
  const auth = await requireRole("lector");
  if (!auth.ok) return auth.response;
  return NextResponse.json(await prisma.cuenta.findMany({ orderBy: { servicio: "asc" }, select: cuentaSelect }));
}

// POST /api/cuentas — editor o administrador. La contraseña se cifra antes de guardarse.
export async function POST(req: Request) {
  const auth = await requireRole("editor");
  if (!auth.ok) return auth.response;

  const parsed = cuentaSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error);
  const { password, ...resto } = parsed.data;

  let passwordReferencia: string;
  try {
    passwordReferencia = cifrar(password);
  } catch (e) {
    if (e instanceof ClaveNoConfigurada) return sinConfigurar();
    return prismaError(e);
  }

  try {
    const creada = await prisma.$transaction(async (tx) => {
      const c = await tx.cuenta.create({
        data: { ...resto, passwordReferencia, passwordEsBoveda: false },
        select: cuentaSelect,
      });
      await tx.accesoLog.create({
        data: {
          usuario: auth.user.name,
          accion: "cuenta.crear",
          cuentaId: c.id,
          detalle: { servicio: c.servicio, usuario: c.usuario },
        },
      });
      return c;
    });
    return NextResponse.json(creada, { status: 201 });
  } catch (e) {
    return prismaError(e);
  }
}
