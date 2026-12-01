// Lectura y normalización de un inventario en CSV (sin dependencias).
// Lo usa scripts/importar-inventario.ts. Todo aquí es puro: no toca la base de datos.

export type FilaCsv = Record<string, string>;

/** Convierte texto CSV en filas. Acepta ; o , como separador, comillas dobles y BOM. */
export function parseCsv(texto: string): FilaCsv[] {
  const t = texto.replace(/^﻿/, "");
  const primera = t.split(/\r?\n/, 1)[0] ?? "";
  const sep = (primera.match(/;/g)?.length ?? 0) > (primera.match(/,/g)?.length ?? 0) ? ";" : ",";

  const registros: string[][] = [];
  let campo = "";
  let fila: string[] = [];
  let entreComillas = false;

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (entreComillas) {
      if (c === '"' && t[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') {
        entreComillas = false;
      } else {
        campo += c;
      }
    } else if (c === '"') {
      entreComillas = true;
    } else if (c === sep) {
      fila.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      fila.push(campo);
      campo = "";
      registros.push(fila);
      fila = [];
    } else {
      campo += c;
    }
  }
  if (campo !== "" || fila.length > 0) {
    fila.push(campo);
    registros.push(fila);
  }

  const noVacias = registros.filter((r) => r.some((c) => c.trim() !== ""));
  if (noVacias.length === 0) return [];
  const encabezados = noVacias[0].map(normalizarEncabezado);
  return noVacias.slice(1).map((r) => {
    const o: FilaCsv = {};
    encabezados.forEach((h, i) => {
      if (h) o[h] = (r[i] ?? "").trim();
    });
    return o;
  });
}

export function normalizarEncabezado(h: string): string {
  return h
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

const TIPOS: Record<string, string> = {
  switch: "switch",
  conmutador: "switch",
  router: "router",
  enrutador: "router",
  firewall: "firewall",
  cortafuegos: "firewall",
  camara: "camara",
  camera: "camara",
  access_point: "access_point",
  accesspoint: "access_point",
  ap: "access_point",
  punto_de_acceso: "access_point",
  servidor: "servidor",
  server: "servidor",
  patch_panel: "patch_panel",
  patchpanel: "patch_panel",
  panel_de_parcheo: "patch_panel",
  otro: "otro",
};

const ESTADOS: Record<string, string> = {
  activo: "activo",
  mantenimiento: "mantenimiento",
  en_mantenimiento: "mantenimiento",
  baja: "baja",
  de_baja: "baja",
};

const clave = (v: string) => normalizarEncabezado(v);

export type EquipoImportado = {
  linea: number; // línea del archivo (1 = encabezados)
  sede: string;
  direccionSede: string | null;
  piso: number;
  sala: string;
  rack: string | null;
  unidadesRack: number;
  nombre: string;
  tipo: string;
  estado: string;
  uInicio: number | null;
  alturaU: number;
  direccionIp: string | null;
  dns: string | null;
  marca: string | null;
  modelo: string | null;
  descripcion: string | null;
  puertos: number | null;
  responsableEmail: string | null;
};

const entero = (v: string | undefined): number | null | "malo" => {
  if (v === undefined || v.trim() === "") return null;
  return /^-?\d+$/.test(v.trim()) ? Number(v.trim()) : "malo";
};

/** Valida y normaliza las filas. Devuelve los equipos válidos y los errores por línea. */
export function normalizarFilas(filas: FilaCsv[]): { equipos: EquipoImportado[]; errores: string[] } {
  const equipos: EquipoImportado[] = [];
  const errores: string[] = [];

  filas.forEach((f, idx) => {
    const linea = idx + 2;
    const err = (m: string) => errores.push(`Línea ${linea}: ${m}`);
    const antes = errores.length;

    const sede = f.sede?.trim();
    const sala = f.sala?.trim();
    const nombre = f.equipo?.trim();
    if (!sede) err("falta la sede");
    if (!sala) err("falta la sala");
    if (!nombre) err("falta el nombre del equipo");

    const tipo = TIPOS[clave(f.tipo ?? "")];
    if (!tipo) err(`tipo de equipo desconocido: «${f.tipo ?? ""}»`);
    const estadoTxt = f.estado?.trim() ? f.estado : "activo";
    const estado = ESTADOS[clave(estadoTxt)];
    if (!estado) err(`estado desconocido: «${estadoTxt}» (usa activo, mantenimiento o baja)`);

    const piso = entero(f.piso || "1");
    if (piso === "malo" || piso === null) err(`piso inválido: «${f.piso}»`);
    const uInicio = entero(f.u_inicio);
    if (uInicio === "malo") err(`u_inicio inválida: «${f.u_inicio}»`);
    const altura = entero(f.altura_u || "1");
    if (altura === "malo" || altura === null || altura < 1 || altura > 42) err(`altura_u inválida: «${f.altura_u}»`);
    const unidades = entero(f.unidades_rack || "42");
    if (unidades === "malo" || unidades === null || unidades < 1 || unidades > 100) err(`unidades_rack inválido: «${f.unidades_rack}»`);
    const puertos = entero(f.puertos);
    if (puertos === "malo" || (typeof puertos === "number" && (puertos < 0 || puertos > 96))) err(`puertos inválido: «${f.puertos}» (0 a 96)`);

    const rack = f.rack?.trim() || null;
    if (rack && uInicio === null) err("el equipo está en un rack pero falta u_inicio");
    if (!rack && uInicio !== null) err("hay u_inicio pero falta el rack");

    const ip = f.ip?.trim() || null;
    if (ip && !/^(\d{1,3}\.){3}\d{1,3}$/.test(ip) && !ip.includes(":")) err(`IP inválida: «${ip}»`);
    if (ip && /^(\d{1,3}\.){3}\d{1,3}$/.test(ip) && ip.split(".").some((o) => Number(o) > 255)) err(`IP inválida: «${ip}»`);

    const email = f.responsable_email?.trim().toLowerCase() || null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err(`correo del responsable inválido: «${email}»`);

    if (errores.length > antes) return;

    equipos.push({
      linea,
      sede: sede!,
      direccionSede: f.direccion?.trim() || null,
      piso: piso as number,
      sala: sala!,
      rack,
      unidadesRack: unidades as number,
      nombre: nombre!,
      tipo,
      estado,
      uInicio: uInicio as number | null,
      alturaU: altura as number,
      direccionIp: ip,
      dns: f.dns?.trim() || null,
      marca: f.marca?.trim() || null,
      modelo: f.modelo?.trim() || null,
      descripcion: f.descripcion?.trim() || null,
      puertos: puertos as number | null,
      responsableEmail: email,
    });
  });

  return { equipos, errores };
}
