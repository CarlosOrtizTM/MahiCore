import { test } from "node:test";
import assert from "node:assert/strict";
import { generarPasswordTemporal, hashPassword, verifyPassword } from "../src/lib/password";

test("una contraseña correcta se verifica", () => {
  assert.equal(verifyPassword("Contraseña-Segura-1", hashPassword("Contraseña-Segura-1")), true);
});

test("una contraseña incorrecta se rechaza", () => {
  assert.equal(verifyPassword("otra-cosa", hashPassword("Contraseña-Segura-1")), false);
});

test("el hash no contiene la contraseña y cada hash usa un salt distinto", () => {
  const a = hashPassword("misma");
  const b = hashPassword("misma");
  assert.ok(!a.includes("misma"));
  assert.notEqual(a, b);
  assert.match(a, /^[0-9a-f]{32}:[0-9a-f]{128}$/); // salt 16 B : hash 64 B
});

test("hashes mal formados no autentican", () => {
  assert.equal(verifyPassword("x", ""), false);
  assert.equal(verifyPassword("x", "sin-dos-puntos"), false);
});

test("la contraseña temporal tiene la longitud pedida y no usa caracteres ambiguos", () => {
  const p = generarPasswordTemporal(14);
  assert.equal(p.length, 14);
  assert.match(p, /^[A-HJ-NP-Za-km-z2-9]+$/);
  assert.notEqual(generarPasswordTemporal(), generarPasswordTemporal());
});
