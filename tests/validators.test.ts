import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cambioPasswordSchema,
  cuentaSchema,
  enlaceSchema,
  equipoSchema,
  puertoUpdateSchema,
  usuarioCrearSchema,
} from "../src/lib/validators";

const equipoValido = { nombre: "SW-CORE-01", tipo: "switch", salaId: "s1" };

test("equipo válido: aplica valores por defecto", () => {
  const r = equipoSchema.parse(equipoValido);
  assert.equal(r.estado, "activo");
  assert.equal(r.alturaU, 1);
  assert.equal(r.direccionIp, null);
});

test("equipo: tipo desconocido se rechaza", () => {
  assert.equal(equipoSchema.safeParse({ ...equipoValido, tipo: "tostadora" }).success, false);
});

test("equipo: nombre muy corto se rechaza", () => {
  assert.equal(equipoSchema.safeParse({ ...equipoValido, nombre: "A" }).success, false);
});

test("equipo: IP válida e inválida", () => {
  assert.equal(equipoSchema.safeParse({ ...equipoValido, direccionIp: "10.0.0.5" }).success, true);
  assert.equal(equipoSchema.safeParse({ ...equipoValido, direccionIp: "999.1.1.1" }).success, false);
  assert.equal(equipoSchema.safeParse({ ...equipoValido, direccionIp: "no-es-ip" }).success, false);
});

test("equipo: altura U y unidad U dentro de rango", () => {
  assert.equal(equipoSchema.safeParse({ ...equipoValido, alturaU: 0 }).success, false);
  assert.equal(equipoSchema.safeParse({ ...equipoValido, alturaU: 43 }).success, false);
  assert.equal(equipoSchema.safeParse({ ...equipoValido, uInicio: 0 }).success, false);
});

test("equipo: cantidad de puertos máxima 96", () => {
  assert.equal(equipoSchema.safeParse({ ...equipoValido, cantidadPuertos: 97 }).success, false);
  assert.equal(equipoSchema.safeParse({ ...equipoValido, cantidadPuertos: 48 }).success, true);
});

test("usuario: formato del nombre y rol", () => {
  assert.equal(usuarioCrearSchema.safeParse({ username: "ana.perez", role: "editor" }).success, true);
  assert.equal(usuarioCrearSchema.safeParse({ username: "a b", role: "editor" }).success, false);
  assert.equal(usuarioCrearSchema.safeParse({ username: "ab", role: "editor" }).success, false);
  assert.equal(usuarioCrearSchema.safeParse({ username: "ana", role: "superadmin" }).success, false);
});

test("cambio de contraseña: mínimo 10 y distinta de la actual", () => {
  assert.equal(cambioPasswordSchema.safeParse({ actual: "vieja-clave-1", nueva: "corta" }).success, false);
  assert.equal(cambioPasswordSchema.safeParse({ actual: "misma-clave-123", nueva: "misma-clave-123" }).success, false);
  assert.equal(cambioPasswordSchema.safeParse({ actual: "vieja-clave-1", nueva: "nueva-clave-segura" }).success, true);
});

test("credencial: campos obligatorios y fecha", () => {
  assert.equal(cuentaSchema.safeParse({ servicio: "SSH switch", usuario: "admin", password: "x" }).success, true);
  assert.equal(cuentaSchema.safeParse({ servicio: "SSH", usuario: "", password: "x" }).success, false);
  assert.equal(cuentaSchema.safeParse({ servicio: "SSH", usuario: "a", password: "" }).success, false);
  assert.equal(cuentaSchema.safeParse({ servicio: "SSH", usuario: "a", password: "x", fechaVencimiento: "no-fecha" }).success, false);
  const r = cuentaSchema.parse({ servicio: "SSH", usuario: "a", password: "x", fechaVencimiento: "2027-01-31" });
  assert.ok(r.fechaVencimiento instanceof Date);
});

test("enlace: medio permitido", () => {
  assert.equal(enlaceSchema.safeParse({ puertoAId: "a", puertoBId: "b", medio: "fibra" }).success, true);
  assert.equal(enlaceSchema.safeParse({ puertoAId: "a", puertoBId: "b", medio: "wifi" }).success, false);
});

test("puerto: VLAN entre 1 y 4094", () => {
  assert.equal(puertoUpdateSchema.safeParse({ vlan: 100 }).success, true);
  assert.equal(puertoUpdateSchema.safeParse({ vlan: 0 }).success, false);
  assert.equal(puertoUpdateSchema.safeParse({ vlan: 4095 }).success, false);
});
