// Prueba de carga de MahiCore (solo lecturas). Sin dependencias: usa fetch de Node 18+.
//
// Uso (CMD, con la app corriendo en localhost:3000):
//   set MAHI_USER=lector
//   set MAHI_PASSWORD=la-contraseña-del-usuario
//   npm run carga
//
// Opcionales:  MAHI_URL (por defecto http://localhost:3000), MAHI_CONCURRENCIA (20), MAHI_SEGUNDOS (20)
//
// SEGURIDAD: úsala con un usuario de prueba (rol lector) y datos ficticios. La contraseña
// se lee del entorno; no se escribe en ningún archivo ni se imprime.

const BASE = (process.env.MAHI_URL ?? "http://localhost:3000").replace(/\/$/, "");
const USUARIO = process.env.MAHI_USER;
const PASSWORD = process.env.MAHI_PASSWORD;
const CONCURRENCIA = Number(process.env.MAHI_CONCURRENCIA ?? 20);
const SEGUNDOS = Number(process.env.MAHI_SEGUNDOS ?? 20);
const RUTAS = ["/api/equipos", "/api/responsables", "/api/cuentas"];

if (!USUARIO || !PASSWORD) {
  console.error("Falta MAHI_USER o MAHI_PASSWORD. Ver instrucciones al inicio de este archivo.");
  process.exit(1);
}
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE) && process.env.MAHI_PERMITIR_REMOTO !== "1") {
  console.error("Por seguridad solo se permite localhost. Para otro servidor define MAHI_PERMITIR_REMOTO=1.");
  process.exit(1);
}

// Cookies mínimas (sin librerías)
const jar = new Map();
function guardarCookies(res) {
  for (const c of res.headers.getSetCookie?.() ?? []) {
    const [par] = c.split(";");
    const i = par.indexOf("=");
    jar.set(par.slice(0, i).trim(), par.slice(i + 1));
  }
}
const cabeceraCookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");

async function iniciarSesion() {
  const r1 = await fetch(`${BASE}/api/auth/csrf`);
  guardarCookies(r1);
  const { csrfToken } = await r1.json();
  const r2 = await fetch(`${BASE}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cabeceraCookie() },
    body: new URLSearchParams({ csrfToken, username: USUARIO, password: PASSWORD, json: "true" }),
  });
  guardarCookies(r2);
  const hayToken = [...jar.keys()].some((k) => k.includes("session-token"));
  if (!hayToken) throw new Error("No se pudo iniciar sesión (usuario/contraseña, cuenta bloqueada o cambio de contraseña pendiente).");
}

const percentil = (ordenado, p) => ordenado[Math.min(ordenado.length - 1, Math.floor((p / 100) * ordenado.length))];

async function main() {
  console.log(`Servidor: ${BASE} · usuario: ${USUARIO}`);
  await iniciarSesion();

  // Comprobación previa: la sesión debe funcionar antes de cargar
  const prueba = await fetch(BASE + RUTAS[0], { headers: { Cookie: cabeceraCookie() } });
  if (!prueba.ok) throw new Error(`La sesión no es válida (HTTP ${prueba.status}).`);

  console.log(`Cargando durante ${SEGUNDOS} s con ${CONCURRENCIA} usuarios simultáneos...`);
  const tiempos = [];
  const estados = new Map();
  let errores = 0;
  const fin = Date.now() + SEGUNDOS * 1000;
  const inicio = Date.now();

  async function trabajador(id) {
    let n = id;
    while (Date.now() < fin) {
      const ruta = RUTAS[n++ % RUTAS.length];
      const t0 = performance.now();
      try {
        const r = await fetch(BASE + ruta, { headers: { Cookie: cabeceraCookie() } });
        await r.arrayBuffer();
        tiempos.push(performance.now() - t0);
        estados.set(r.status, (estados.get(r.status) ?? 0) + 1);
        if (r.status >= 500) errores++;
      } catch {
        errores++;
        estados.set("red", (estados.get("red") ?? 0) + 1);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCIA }, (_, i) => trabajador(i)));

  const dur = (Date.now() - inicio) / 1000;
  tiempos.sort((a, b) => a - b);
  const total = tiempos.length;
  const media = tiempos.reduce((a, b) => a + b, 0) / (total || 1);
  const ok2xx = [...estados].filter(([k]) => typeof k === "number" && k < 300).reduce((a, [, v]) => a + v, 0);

  console.log("\n=========== RESULTADO ===========");
  console.log(`Peticiones totales:      ${total}`);
  console.log(`Duración:                ${dur.toFixed(1)} s`);
  console.log(`Peticiones por segundo:  ${(total / dur).toFixed(1)}`);
  console.log(`Tiempo medio:            ${media.toFixed(0)} ms`);
  console.log(`Mediana (p50):           ${percentil(tiempos, 50)?.toFixed(0)} ms`);
  console.log(`p95:                     ${percentil(tiempos, 95)?.toFixed(0)} ms`);
  console.log(`p99:                     ${percentil(tiempos, 99)?.toFixed(0)} ms`);
  console.log(`Máximo:                  ${tiempos[total - 1]?.toFixed(0)} ms`);
  console.log(`Respuestas correctas:    ${ok2xx} de ${total} (${((ok2xx / (total || 1)) * 100).toFixed(1)} %)`);
  console.log(`Errores (5xx o de red):  ${errores}`);
  console.log(`Códigos HTTP:            ${[...estados].map(([k, v]) => `${k}×${v}`).join("  ")}`);
  console.log("=================================");
}

main().catch((e) => {
  console.error("ERROR:", e.message);
  process.exit(1);
});
