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

/**
 * Une el archivo con las variables de entorno: el archivo manda y el entorno (p. ej. variables de usuario de
 * Windows, las mismas que usa el MCP de Coolify) rellena las claves conocidas que falten o estén vacías.
 */
export function mergeWithProcessEnv(fileValues, processEnv) {
  const values = { ...fileValues };
  for (const key of [...REQUIRED_KEYS, ...OPTIONAL_KEYS]) if (!values[key] && processEnv[key]) values[key] = processEnv[key];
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

const isLocalHost = (hostname) => hostname === "localhost" || hostname === "127.0.0.1";

/**
 * Valida un origen http(s) sin credenciales, ruta, query ni fragmento. https obligatorio salvo localhost/127.0.0.1.
 * Devuelve el origen normalizado o `null` (nunca el texto de entrada).
 */
export function validateOrigin(input) {
  let url;
  try { url = new URL(String(input)); } catch { return null; }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLocalHost(url.hostname))) return null;
  if (url.username || url.password || url.search || url.hash || !["", "/"].includes(url.pathname)) return null;
  if (/[?#]/.test(String(input)) ) return null; // `?` o `#` vacíos también cuentan
  return url.origin;
}

/** Minutos de espera → milisegundos; `null` si no es un número finito > 0 (máx. 24 h). */
export function parseTimeoutMin(value) {
  const text = String(value ?? "").trim();
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const minutes = Number(text);
  return Number.isFinite(minutes) && minutes > 0 && minutes <= 1440 ? minutes * 60_000 : null;
}

const NETWORK_CODES = new Set(["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "ECONNRESET", "EAI_AGAIN", "EHOSTUNREACH", "ENETUNREACH", "CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT", "UND_ERR_CONNECT_TIMEOUT"]);

/** Código de red controlado de un error de `fetch`; si no está en la lista blanca, «error de red». Nunca `error.message`. */
export function networkErrorCode(error) {
  if (error?.name === "TimeoutError" || error?.name === "AbortError") return "tiempo agotado";
  const code = error?.cause?.code ?? error?.code;
  return typeof code === "string" && NETWORK_CODES.has(code) ? code : "error de red";
}

/** `deployment_uuid` de Coolify: alfanumérico y guiones, 8–64 caracteres. */
export function isValidDeploymentUuid(value) {
  return typeof value === "string" && /^[A-Za-z0-9-]{8,64}$/.test(value);
}

const STATUS_MESSAGES = { queued: "en cola", in_progress: "en curso", running: "en curso", finished: "terminado", success: "terminado" };

/** Clasifica el estado de Coolify: `{ kind: "pending"|"done"|"failed"|"unknown", message }` con textos locales (sin eco). */
export function classifyStatus(raw) {
  const status = String(raw ?? "").toLowerCase();
  if (status === "finished") return { kind: "done", message: STATUS_MESSAGES.finished };
  if (/^(failed|error|cancelled)/.test(status)) return { kind: "failed", message: "fallido o cancelado" };
  if (status in STATUS_MESSAGES) return { kind: "pending", message: STATUS_MESSAGES[status] };
  return { kind: "unknown", message: "estado no reconocido" };
}

/** Salud sana: HTTP 200 exacto (sin seguir redirecciones) y JSON `{ status: "ok" }`. */
export function isHealthy(httpStatus, body) {
  return httpStatus === 200 && body !== null && typeof body === "object" && body.status === "ok";
}
