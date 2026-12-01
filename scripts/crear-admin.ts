// Crea el PRIMER administrador de una instalación nueva (producción).
// NO borra nada y NO usa contraseñas conocidas: genera una temporal aleatoria que se muestra una sola vez
// y el usuario debe cambiarla al ingresar.
//
//   docker compose -f docker-compose.prod.yml exec app npx tsx scripts/crear-admin.ts mi_usuario
//   (en local: npx tsx scripts/crear-admin.ts mi_usuario)
import { PrismaClient } from "@prisma/client";
import { generarPasswordTemporal, hashPassword } from "../src/lib/password";

async function main() {
  const username = (process.argv[2] ?? "").trim();
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
    console.error("Uso: crear-admin.ts <usuario>   (3 a 40 caracteres: letras, números, punto, guion o guion bajo)");
    process.exit(1);
  }
  const prisma = new PrismaClient();
  try {
    if (await prisma.user.findUnique({ where: { username } })) {
      console.error(`El usuario «${username}» ya existe. No se modificó nada.`);
      process.exit(1);
    }
    const password = generarPasswordTemporal(16);
    await prisma.$transaction([
      prisma.user.create({
        data: { username, passwordHash: hashPassword(password), role: "administrador", cambioPendiente: true },
      }),
      prisma.accesoLog.create({
        data: { usuario: "script", accion: "usuario.crear", detalle: { objetivo: username, rol: "administrador" } },
      }),
    ]);
    console.log("\nAdministrador creado.");
    console.log(`  Usuario:               ${username}`);
    console.log(`  Contraseña temporal:   ${password}`);
    console.log("Se muestra UNA sola vez. Deberá cambiarla en el primer ingreso.\n");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
