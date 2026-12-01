import { test } from "node:test";
import assert from "node:assert/strict";
import { ClaveNoConfigurada, cifrar, descifrar } from "../src/lib/crypto";

const CLAVE_PRUEBA = "a".repeat(64); // clave ficticia, solo para pruebas

function conClave<T>(valor: string | undefined, fn: () => T): T {
  const anterior = process.env.ENCRYPTION_KEY;
  if (valor === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = valor;
  try {
    return fn();
  } finally {
    if (anterior === undefined) delete process.env.ENCRYPTION_KEY;
    else process.env.ENCRYPTION_KEY = anterior;
  }
}

test("cifrar y descifrar devuelve el texto original", () => {
  conClave(CLAVE_PRUEBA, () => {
    const secreto = "Cl4ve-Sup3r#Secreta ñ áé";
    assert.equal(descifrar(cifrar(secreto)), secreto);
  });
});

test("el texto cifrado no contiene la contraseña en claro", () => {
  conClave(CLAVE_PRUEBA, () => {
    assert.ok(!cifrar("MiClaveVisible123").includes("MiClaveVisible123"));
  });
});

test("la misma contraseña produce textos cifrados distintos (IV aleatorio)", () => {
  conClave(CLAVE_PRUEBA, () => {
    assert.notEqual(cifrar("igual"), cifrar("igual"));
  });
});

test("si el dato guardado se altera, el descifrado falla", () => {
  conClave(CLAVE_PRUEBA, () => {
    const partes = cifrar("secreto").split(".");
    const datos = Buffer.from(partes[3], "base64");
    datos[0] ^= 1; // cambia un solo bit
    partes[3] = datos.toString("base64");
    assert.throws(() => descifrar(partes.join(".")));
  });
});

test("con otra clave no se puede descifrar", () => {
  const guardado = conClave(CLAVE_PRUEBA, () => cifrar("secreto"));
  conClave("b".repeat(64), () => {
    assert.throws(() => descifrar(guardado));
  });
});

test("sin clave válida se rechaza con ClaveNoConfigurada", () => {
  for (const mala of [undefined, "", "corta", "z".repeat(64)]) {
    conClave(mala, () => assert.throws(() => cifrar("x"), ClaveNoConfigurada));
  }
});

test("un formato desconocido se rechaza", () => {
  conClave(CLAVE_PRUEBA, () => {
    assert.throws(() => descifrar("v9.a.b.c"));
    assert.throws(() => descifrar("texto-plano"));
  });
});
