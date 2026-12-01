import { test } from "node:test";
import assert from "node:assert/strict";
import { validarUbicacion } from "../src/lib/rack";

type Otro = { nombre: string; uInicio: number | null; alturaU: number };

// Transacción simulada: un rack de 42U y una lista de equipos ya instalados.
function txFalsa(otros: Otro[], rack: { unidadesU: number; salaId: string } | null = { unidadesU: 42, salaId: "sala-1" }) {
  return {
    $queryRaw: async () => [],
    rack: { findUnique: async () => (rack ? { id: "rack-1", ...rack } : null) },
    equipo: { findMany: async () => otros },
  } as never;
}

const base = { salaId: null, rackId: "rack-1", alturaU: 1 };

test("sin rack, pide la sala", async () => {
  const r = await validarUbicacion(txFalsa([]), { salaId: null, rackId: null, uInicio: null, alturaU: 1 });
  assert.equal(r.ok, false);
});

test("sin rack y con sala, queda fuera de rack", async () => {
  const r = await validarUbicacion(txFalsa([]), { salaId: "sala-9", rackId: null, uInicio: null, alturaU: 1 });
  assert.deepEqual(r, { ok: true, salaId: "sala-9", uInicio: null });
});

test("un rack inexistente se rechaza", async () => {
  const r = await validarUbicacion(txFalsa([], null), { ...base, uInicio: 1 });
  assert.equal(r.ok, false);
});

test("en un rack hay que indicar la unidad U", async () => {
  const r = await validarUbicacion(txFalsa([]), { ...base, uInicio: null });
  assert.equal(r.ok, false);
});

test("un equipo que se pasa del tamaño del rack se rechaza", async () => {
  const r = await validarUbicacion(txFalsa([]), { ...base, uInicio: 42, alturaU: 2 });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 400);
});

test("el último espacio del rack (U42) es válido", async () => {
  const r = await validarUbicacion(txFalsa([]), { ...base, uInicio: 42, alturaU: 1 });
  assert.equal(r.ok, true);
});

test("choque total: misma unidad U", async () => {
  const r = await validarUbicacion(txFalsa([{ nombre: "SW-01", uInicio: 10, alturaU: 1 }]), { ...base, uInicio: 10 });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 409);
});

test("choque parcial: un equipo de 2U que invade a otro", async () => {
  const r = await validarUbicacion(txFalsa([{ nombre: "SRV-01", uInicio: 11, alturaU: 2 }]), { ...base, uInicio: 10, alturaU: 2 });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.error, /SRV-01/);
});

test("unidades contiguas no chocan", async () => {
  const otros = [{ nombre: "SW-01", uInicio: 10, alturaU: 2 }];
  assert.equal((await validarUbicacion(txFalsa(otros), { ...base, uInicio: 12 })).ok, true);
  assert.equal((await validarUbicacion(txFalsa(otros), { ...base, uInicio: 8, alturaU: 2 })).ok, true);
});

test("devuelve la sala del rack cuando es válido", async () => {
  const r = await validarUbicacion(txFalsa([]), { ...base, uInicio: 5 });
  assert.deepEqual(r, { ok: true, salaId: "sala-1", uInicio: 5 });
});

test("el mensaje de choque de 1U dice «La unidad U20», sin rango", async () => {
  const r = await validarUbicacion(txFalsa([{ nombre: "SW-01", uInicio: 20, alturaU: 1 }]), { ...base, uInicio: 20 });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.match(r.error, /^La unidad U20 choca con «SW-01» \(U20\)$/);
  }
});

test("el mensaje de choque de varias U conserva el rango", async () => {
  const r = await validarUbicacion(txFalsa([{ nombre: "SRV-01", uInicio: 11, alturaU: 2 }]), { ...base, uInicio: 10, alturaU: 2 });
  if (!r.ok) assert.match(r.error, /^Las unidades U10–U11 chocan con «SRV-01» \(U11–U12\)$/);
});
