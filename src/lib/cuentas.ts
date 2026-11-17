import { NextResponse } from "next/server";

// Nunca se incluye passwordReferencia: la contraseña solo sale por /revelar.
export const cuentaSelect = {
  id: true,
  servicio: true,
  usuario: true,
  fechaVencimiento: true,
  equipo: { select: { id: true, nombre: true } },
  responsable: { select: { id: true, nombre: true } },
} as const;

export const sinConfigurar = () =>
  NextResponse.json(
    { error: "La bóveda no está configurada en el servidor (falta ENCRYPTION_KEY)." },
    { status: 503 },
  );
