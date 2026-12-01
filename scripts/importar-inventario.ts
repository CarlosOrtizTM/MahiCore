// Importa un inventario desde un CSV (exportado del Excel del mapa de red).
//
//   Revisar sin escribir nada (valida todo, incluidas las colisiones de unidades U):
//     npx tsx scripts/importar-inventario.ts inventario.csv
//   Aplicar de verdad (todo o nada):
//     npx tsx scripts/importar-inventario.ts inventario.csv --aplicar
//
// - Es idempotente: un equipo con el mismo nombre en la misma sala se omite, no se duplica.
// - Si hay UN error, no se escribe NADA.
// - El archivo y los datos se quedan en este equipo; el script no los envía a ningún lado.
// Columnas: ver docs/plantilla-inventario.csv
import { readFileSync } from "node:fs";
import { PrismaClient, type Prisma } from "@prisma/client";
import { normalizarFilas, parseCsv } from "../src/lib/importar";
import { validarUbicacion } from "../src/lib/rack";
import { puertosPara } from "../src/lib/puertos";

class Revertir extends Error {}

async function main() {
  const archivo = process.argv[2];
  const aplicar = process.argv.includes("--aplicar");
  if (!archivo) {
    console.error("Uso: importar-inventario.ts <archivo.csv> [--aplicar]");
    process.exit(1);
  }

  const { equipos, errores } = normalizarFilas(parseCsv(readFileSync(archivo, "utf8")));
  if (errores.length > 0) {
    console.error(`\nEl archivo tiene ${errores.length} error(es). No se escribió nada:\n`);
    errores.slice(0, 50).forEach((e) => console.error("  - " + e));
    if (errores.length > 50) console.error(`  ... y ${errores.length - 50} más`);
    process.exit(1);
  }
  if (equipos.length === 0) {
    console.error("El archivo no tiene filas de equipos.");
    process.exit(1);
  }

  const prisma = new PrismaClient();
  const r = { sedes: 0, pisos: 0, salas: 0, racks: 0, equipos: 0, omitidos: 0, sinResponsable: 0 };
  const problemas: string[] = [];

  try {
    await prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        const sedes = new Map<string, string>();
        const pisos = new Map<string, string>();
        const salas = new Map<string, string>();
        const racks = new Map<string, string>();

        for (const e of equipos) {
          // Sede → Piso → Sala → Rack (se crean si no existen)
          let sedeId = sedes.get(e.sede);
          if (!sedeId) {
            const s = await tx.sede.findUnique({ where: { nombre: e.sede } });
            sedeId = s?.id ?? (await tx.sede.create({ data: { nombre: e.sede, direccion: e.direccionSede } })).id;
            if (!s) r.sedes++;
            sedes.set(e.sede, sedeId);
          }
          const kPiso = `${sedeId}|${e.piso}`;
          let pisoId = pisos.get(kPiso);
          if (!pisoId) {
            const p = await tx.piso.findFirst({ where: { sedeId, numero: e.piso } });
            pisoId = p?.id ?? (await tx.piso.create({ data: { sedeId, numero: e.piso } })).id;
            if (!p) r.pisos++;
            pisos.set(kPiso, pisoId);
          }
          const kSala = `${pisoId}|${e.sala}`;
          let salaId = salas.get(kSala);
          if (!salaId) {
            const s = await tx.sala.findFirst({ where: { pisoId, nombre: e.sala } });
            salaId = s?.id ?? (await tx.sala.create({ data: { pisoId, nombre: e.sala } })).id;
            if (!s) r.salas++;
            salas.set(kSala, salaId);
          }
          let rackId: string | null = null;
          if (e.rack) {
            const kRack = `${salaId}|${e.rack}`;
            rackId = racks.get(kRack) ?? null;
            if (!rackId) {
              const k = await tx.rack.findFirst({ where: { salaId, nombre: e.rack } });
              rackId = k?.id ?? (await tx.rack.create({ data: { salaId, nombre: e.rack, unidadesU: e.unidadesRack } })).id;
              if (!k) r.racks++;
              racks.set(kRack, rackId);
            }
          }

          // Equipo: se omite si ya existe con el mismo nombre en la sala
          const existe = await tx.equipo.findFirst({ where: { salaId, nombre: e.nombre } });
          if (existe) {
            r.omitidos++;
            continue;
          }

          let responsableId: string | null = null;
          if (e.responsableEmail) {
            const resp = await tx.responsable.findUnique({ where: { email: e.responsableEmail } });
            if (resp) responsableId = resp.id;
            else {
              r.sinResponsable++;
              problemas.push(`Línea ${e.linea}: el responsable «${e.responsableEmail}» no existe; el equipo se importó sin responsable.`);
            }
          }

          const ubic = await validarUbicacion(tx, { salaId, rackId, uInicio: e.uInicio, alturaU: e.alturaU });
          if (!ubic.ok) throw new Error(`Línea ${e.linea} («${e.nombre}»): ${ubic.error}`);

          const tipo = e.tipo as Prisma.EquipoCreateInput["tipo"];
          await tx.equipo.create({
            data: {
              nombre: e.nombre,
              tipo,
              estado: e.estado as Prisma.EquipoCreateInput["estado"],
              salaId: ubic.salaId,
              rackId,
              uInicio: ubic.uInicio,
              alturaU: e.alturaU,
              responsableId,
              direccionIp: e.direccionIp,
              dns: e.dns,
              marca: e.marca,
              modelo: e.modelo,
              descripcion: e.descripcion,
              puertos: { create: puertosPara(tipo, e.puertos) },
            },
          });
          r.equipos++;
        }

        if (aplicar) {
          await tx.accesoLog.create({
            data: { usuario: "script", accion: "inventario.importar", detalle: { archivo: archivo.split(/[\\/]/).pop(), ...r } },
          });
        } else {
          throw new Revertir(); // modo revisión: se deshace todo
        }
      },
      { maxWait: 60_000, timeout: 600_000 },
    );
  } catch (e) {
    if (!(e instanceof Revertir)) {
      console.error("\nNo se pudo importar. No se escribió nada.\n  " + (e instanceof Error ? e.message : e));
      process.exit(1);
    }
  } finally {
    await prisma.$disconnect();
  }

  console.log(aplicar ? "\n=== IMPORTACIÓN APLICADA ===" : "\n=== REVISIÓN (no se escribió nada) ===");
  console.log(`Sedes nuevas:     ${r.sedes}`);
  console.log(`Pisos nuevos:     ${r.pisos}`);
  console.log(`Salas nuevas:     ${r.salas}`);
  console.log(`Racks nuevos:     ${r.racks}`);
  console.log(`Equipos ${aplicar ? "creados" : "a crear"}:  ${r.equipos}`);
  console.log(`Equipos omitidos (ya existían): ${r.omitidos}`);
  problemas.forEach((p) => console.log("AVISO: " + p));
  if (!aplicar) console.log("\nSi todo se ve bien, repite el comando agregando --aplicar");
}

main();
