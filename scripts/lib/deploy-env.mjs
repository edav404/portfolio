/**
 * Utilidades puras de scripts/deploy-coolify.mjs: parser de `private/coolify.env` y enmascarado de secretos.
 * Sin dependencias ni efectos (el test unitario las importa tal cual).
 */

export const REQUIRED_KEYS = ["COOLIFY_URL", "COOLIFY_TOKEN", "COOLIFY_APP_UUID"];
export const OPTIONAL_KEYS = ["CF_ZONE_ID", "CF_API_TOKEN"];

/** Parser mínimo de .env: `CLAVE=valor`, comentarios con `#`, comillas simples/dobles opcionales, `export ` opcional. */
export function parseEnv(text) {
  const values = {};
  for (const raw of String(text).replace(/^﻿/, "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    const quote = value[0];
    if ((quote === '"' || quote === "'") && value.lastIndexOf(quote) > 0) value = value.slice(1, value.lastIndexOf(quote));
    else value = value.replace(/\s+#.*$/, "");
    values[match[1]] = value;
  }
  return values;
}

/** Claves obligatorias ausentes o vacías (solo nombres, nunca valores). */
export function missingKeys(values) {
  return REQUIRED_KEYS.filter((key) => !values[key]);
}

/** Enmascara un secreto: no revela nada de valores cortos y solo la longitud en los largos. */
export function maskSecret(value) {
  if (!value) return "(vacío)";
  return `****** (${String(value).length} caracteres)`;
}

/** Sustituye en un texto cualquier aparición de los secretos dados (para mensajes de error de la red). */
export function redact(text, secrets) {
  let out = String(text);
  for (const secret of secrets) if (secret && secret.length >= 4) out = out.split(secret).join("******");
  return out;
}
