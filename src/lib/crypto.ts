import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

/**
 * Cifrado de credenciales con AES-256-GCM (cifrado autenticado).
 *
 * - La clave (32 bytes) sale de ENCRYPTION_KEY: 64 caracteres hexadecimales.
 *   Vive solo en el .env del servidor; nunca va al repositorio.
 * - Cada contraseña usa un IV aleatorio propio (12 bytes), así dos contraseñas
 *   iguales no producen el mismo texto cifrado.
 * - GCM añade una etiqueta de autenticación: si alguien altera el valor en la
 *   base de datos, el descifrado falla en vez de devolver basura.
 *
 * Formato guardado: "v1.<iv>.<etiqueta>.<cifrado>" (base64). El prefijo v1
 * permite cambiar de algoritmo o rotar la clave en el futuro.
 */
export class ClaveNoConfigurada extends Error {
  constructor() {
    super("ENCRYPTION_KEY no está configurada o no tiene 64 caracteres hexadecimales.");
  }
}

function clave(): Buffer {
  const hex = process.env.ENCRYPTION_KEY ?? "";
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) throw new ClaveNoConfigurada();
  return Buffer.from(hex, "hex");
}

export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", clave(), iv);
  const cifrado = Buffer.concat([cipher.update(texto, "utf8"), cipher.final()]);
  const etiqueta = cipher.getAuthTag();
  return ["v1", iv.toString("base64"), etiqueta.toString("base64"), cifrado.toString("base64")].join(".");
}

export function descifrar(guardado: string): string {
  const [version, iv, etiqueta, cifrado] = guardado.split(".");
  if (version !== "v1" || !iv || !etiqueta || !cifrado) {
    throw new Error("Formato de credencial no reconocido");
  }
  const decipher = createDecipheriv("aes-256-gcm", clave(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(etiqueta, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(cifrado, "base64")), decipher.final()]).toString("utf8");
}
