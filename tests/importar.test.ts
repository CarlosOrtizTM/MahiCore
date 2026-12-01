import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizarFilas, parseCsv } from "../src/lib/importar";

test("lee CSV con punto y coma, comillas, BOM y saltos CRLF", () => {
  const csv = '﻿Sede;Dirección;Piso;Sala;Rack;Equipo;Tipo\r\n"Sede ""Norte""";Calle 1 # 2;1;Sala A;Rack-1;SW-01;Switch\r\n';
  const filas = parseCsv(csv);
  assert.equal(filas.length, 1);
  assert.equal(filas[0].sede, 'Sede "Norte"');
  assert.equal(filas[0].direccion, "Calle 1 # 2");
  assert.equal(filas[0].equipo, "SW-01");
});

test("lee CSV con coma y campos con coma entre comillas", () => {
  const filas = parseCsv('sede,sala,equipo\n"Sede, Centro",Sala 1,"FW, principal"\n');
  assert.equal(filas[0].sede, "Sede, Centro");
  assert.equal(filas[0].equipo, "FW, principal");
});

test("ignora líneas vacías", () => {
  assert.equal(parseCsv("sede;sala\n\n;\n").length, 0);
});

const base = { sede: "Sede 1", piso: "1", sala: "Sala A", equipo: "SW-01", tipo: "Switch" };

test("fila válida: valores por defecto", () => {
  const { equipos, errores } = normalizarFilas([base]);
  assert.deepEqual(errores, []);
  assert.equal(equipos[0].tipo, "switch");
  assert.equal(equipos[0].estado, "activo");
  assert.equal(equipos[0].alturaU, 1);
  assert.equal(equipos[0].rack, null);
});

test("acepta sinónimos de tipo y estado", () => {
  const { equipos, errores } = normalizarFilas([
    { ...base, tipo: "Punto de acceso", estado: "En mantenimiento" },
    { ...base, equipo: "X", tipo: "Cámara", estado: "De baja" },
  ]);
  assert.deepEqual(errores, []);
  assert.equal(equipos[0].tipo, "access_point");
  assert.equal(equipos[0].estado, "mantenimiento");
  assert.equal(equipos[1].tipo, "camara");
  assert.equal(equipos[1].estado, "baja");
});

test("reporta errores con la línea del archivo", () => {
  const { equipos, errores } = normalizarFilas([
    base,
    { ...base, tipo: "tostadora" },
    { ...base, ip: "999.1.1.1" },
    { ...base, rack: "R1" }, // en rack sin u_inicio
    { ...base, u_inicio: "5" }, // u_inicio sin rack
    { ...base, sede: "" },
  ]);
  assert.equal(equipos.length, 1);
  assert.equal(errores.length, 5);
  assert.match(errores[0], /^Línea 3:.*tipo/);
  assert.match(errores[1], /^Línea 4:.*IP/);
  assert.match(errores[2], /^Línea 5:.*u_inicio/);
  assert.match(errores[3], /^Línea 6:.*rack/);
  assert.match(errores[4], /^Línea 7:.*sede/);
});

test("rack con unidad U válida", () => {
  const { equipos, errores } = normalizarFilas([{ ...base, rack: "Rack-1", u_inicio: "10", altura_u: "2", unidades_rack: "42" }]);
  assert.deepEqual(errores, []);
  assert.equal(equipos[0].uInicio, 10);
  assert.equal(equipos[0].alturaU, 2);
});
