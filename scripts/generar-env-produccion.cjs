// Genera .env.production con claves aleatorias nuevas (no sobrescribe uno existente).
//   node scripts/generar-env-produccion.cjs https://mahicore.empresa.local
const fs = require("fs");
const crypto = require("crypto");

const url = process.argv[2];
if (!url || !/^https?:\/\//.test(url)) {
  console.error("Uso: node scripts/generar-env-produccion.cjs <URL_con_que_se_accedera>   (ej. https://mahicore.empresa.local)");
  process.exit(1);
}
if (fs.existsSync(".env.production")) {
  console.error(".env.production ya existe: no se sobrescribe (si lo pierdes, las credenciales de la bóveda no se podrán descifrar).");
  process.exit(1);
}
const contenido = [
  `POSTGRES_PASSWORD=${crypto.randomBytes(24).toString("hex")}`,
  `NEXTAUTH_URL=${url.replace(/\/$/, "")}`,
  `NEXTAUTH_SECRET=${crypto.randomBytes(32).toString("base64")}`,
  `ENCRYPTION_KEY=${crypto.randomBytes(32).toString("hex")}`,
  "APP_PORT=3000",
  "APP_BIND=0.0.0.0",
  "",
].join("\n");
fs.writeFileSync(".env.production", contenido, { mode: 0o600 });
console.log(".env.production creado.");
console.log("IMPORTANTE: guarda una copia de ENCRYPTION_KEY en el gestor de secretos de la empresa. Sin ella no se pueden recuperar las credenciales de la bóveda.");
