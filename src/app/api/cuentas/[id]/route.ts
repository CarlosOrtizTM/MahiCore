import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/guard";
import { cuentaUpdateSchema } from "@/lib/validators";
import { badRequest, prismaError } from "@/lib/api";
import { ClaveNoConfigurada, cifrar } from "@/lib/crypto";
import { cuentaSelect, sinConfigurar } from "@/lib/cuentas";

// PUT /api/cuentas/:id — editor o administrador. Si llega "password", se rota (se cifra de nuevo).
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole("editor");
  if (!auth.ok) return auth.response;

  const parsed = cuentaUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error);
  const { password, ...resto } = parsed.data;

  const data: Record<string, unknown> = { ...resto };
  if (password) {
    try {
      data.passwordReferencia = cifrar(password);
      data.passwordEsBoveda = false;
    } catch (e) {
      if (e instanceof ClaveNoConfigurada) return sinConfigurar();
      return prismaError(e);
    }
  }

  try {
    const actualizada = await prisma.$transaction(async (tx) => {
      const c = await tx.cuenta.update({ where: { id: params.id }, data, select: cuentaSelect });
      await tx.accesoLog.create({
        data: {
          usuario: auth.user.name,
          accion: password ? "cuenta.rotar" : "cuenta.modificar",
          cuentaId: c.id,
          detalle: { servicio: c.servicio, usuario: c.usuario },
        },
      });
      return c;
    });
    return NextResponse.json(actualizada);
  } catch (e) {
    return prismaError(e);
  }
}

// DELETE /api/cuentas/:id — solo administrador
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole("administrador");
  if (!auth.ok) return auth.response;

  try {
    await prisma.$transaction(async (tx) => {
      const c = await tx.cuenta.delete({ where: { id: params.id }, select: { servicio: true, usuario: true } });
      await tx.accesoLog.create({
        data: {
          usuario: auth.user.name,
          accion: "cuenta.eliminar",
          detalle: { servicio: c.servicio, usuario: c.usuario },
        },
      });
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return prismaError(e);
  }
}
