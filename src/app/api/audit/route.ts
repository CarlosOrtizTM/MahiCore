import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/guard";

// GET /api/audit — solo administrador. Últimos accesos y cambios (por defecto 100, máximo 500).
export async function GET(req: Request) {
  const auth = await requireRole("administrador");
  if (!auth.ok) return auth.response;

  const limite = Math.min(Math.max(Number(new URL(req.url).searchParams.get("limit")) || 100, 1), 500);
  const filas = await prisma.accesoLog.findMany({ orderBy: { fecha: "desc" }, take: limite });
  return NextResponse.json(filas);
}
