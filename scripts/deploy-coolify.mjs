#!/usr/bin/env node
/**
 * Despliegue por la API de Coolify + espera de salud en producción + purga opcional de Cloudflare.
 * Sin dependencias (fetch nativo). Runbook: docs/despliegue-fase6.md.
 *
 * Uso: npm run deploy -- [--site https://edav.com.co] [--dry-run] [--force] [--timeout-min 15] [--verify-only]
 *
 * - Sin `--verify-only`: redeploy manual (sin merge). Dispara el despliegue por la API de Coolify.
 * - `--verify-only`: NO dispara nada. Para después de fusionar en main (Auto Deploy de Coolify): espera a que
 *   /api/health/ responda 200 con {"status":"ok"} y purga Cloudflare si hay credenciales. La app no expone
 *   buildId ni cabecera de build, así que solo se comprueba la salud.
 *
 * Salida segura: nunca se imprime `--site` crudo, `error.message` ni valores devueltos por Coolify (solo el
 * origen validado, la operación, un código de red controlado y mensajes locales).
 *
 * Lee `private/coolify.env` (ignorado por git, opcional) y, para lo que falte, las variables de entorno:
 * COOLIFY_URL, COOLIFY_TOKEN, COOLIFY_APP_UUID y, opcionales, CF_ZONE_ID y CF_API_TOKEN (permiso "Cache Purge"
 * limitado a la zona). Nunca imprime valores secretos.
 *
 * Supuestos sobre la API v4 de Coolify (https://coolify.io/docs/api-reference), a confirmar en el primer uso real:
 * - Disparar: `GET {COOLIFY_URL}/api/v1/deploy?uuid=<app>&force=<bool>` con `Authorization: Bearer <token>`;
 *   responde `{ deployments: [{ message, resource_uuid, deployment_uuid }] }`.
 * - Estado: `GET {COOLIFY_URL}/api/v1/deployments/<deployment_uuid>` → `{ status }` con valores como
 *   queued, in_progress, finished, failed, cancelled-by-user (se tratan failed/error/cancelled* como fallo).
 * - Cloudflare: `POST https://api.cloudflare.com/client/v4/zones/<zone>/purge_cache` con `{ purge_everything: true }`.
 *
 * Variables solo para pruebas con servidores simulados: EDAV_DEPLOY_POLL_MS (intervalo de sondeo) y
 * EDAV_CF_API_BASE (origen de Cloudflare; mismas reglas que COOLIFY_URL).
 */
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { classifyStatus, isHealthy, isValidDeploymentUuid, maskSecret, mergeWithProcessEnv, missingKeys, networkErrorCode, parseEnv, parseTimeoutMin, validateOrigin } from "./lib/deploy-env.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = process.env.COOLIFY_ENV_FILE ? resolve(process.env.COOLIFY_ENV_FILE) : resolve(root, "private", "coolify.env");
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const dryRun = flag("--dry-run");
const force = flag("--force");
const verifyOnly = flag("--verify-only");
const pollMs = Number(process.env.EDAV_DEPLOY_POLL_MS) > 0 ? Number(process.env.EDAV_DEPLOY_POLL_MS) : 10_000;
const healthPollMs = Math.min(5_000, pollMs);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (message) => { console.error(`✗ ${message}`); process.exit(1); };

// Validar argumentos antes de cualquier lectura o petición; los errores no repiten la entrada.
const site = validateOrigin(option("--site", "https://edav.com.co"));
if (!site) fail("--site no es válido: se espera un origen https://dominio (http solo con localhost/127.0.0.1) sin credenciales, ruta, query ni fragmento.");
const timeoutMs = parseTimeoutMin(option("--timeout-min", "15"));
if (!timeoutMs) fail("--timeout-min debe ser un número mayor que 0 (minutos).");

let text = "";
try { text = await readFile(envPath, "utf8"); } catch { /* opcional: las claves pueden venir del entorno */ }
const env = mergeWithProcessEnv(parseEnv(text), process.env);
const missing = missingKeys(env);
if (missing.length) fail(`Faltan o están vacías (en private/coolify.env o en variables de entorno): ${missing.join(", ")}. Opcionales: CF_ZONE_ID y CF_API_TOKEN. Ver docs/despliegue-fase6.md.`);
const coolifyOrigin = validateOrigin(env.COOLIFY_URL);
if (!coolifyOrigin) fail("COOLIFY_URL no es válida: debe ser https://host (http solo con localhost/127.0.0.1), sin credenciales, ruta, query ni fragmento.");
const apiBase = `${coolifyOrigin}/api/v1`;
const cloudflareBase = process.env.EDAV_CF_API_BASE ? validateOrigin(process.env.EDAV_CF_API_BASE) : "https://api.cloudflare.com";
if (!cloudflareBase) fail("EDAV_CF_API_BASE no es válida.");
const purge = Boolean(env.CF_ZONE_ID && env.CF_API_TOKEN);
const healthUrl = `${site}/api/health/`;

if (dryRun) {
  console.log("Modo --dry-run: no se llama a ninguna API.");
  if (verifyOnly) {
    console.log("Modo --verify-only: no se dispara ningún despliegue.");
    console.log(`1. Esperar 200 con {"status":"ok"} en ${healthUrl} (timeout ${timeoutMs / 60_000} min)`);
  } else {
    console.log(`1. GET ${apiBase}/deploy?uuid=${encodeURIComponent(env.COOLIFY_APP_UUID)}&force=${force}  (Bearer ${maskSecret(env.COOLIFY_TOKEN)})`);
    console.log(`2. Sondear GET ${apiBase}/deployments/<deployment_uuid> hasta finished/failed (timeout ${timeoutMs / 60_000} min)`);
    console.log(`3. Esperar 200 con {"status":"ok"} en ${healthUrl}`);
  }
  console.log(purge ? `${verifyOnly ? 2 : 4}. POST ${cloudflareBase}/client/v4/zones/${encodeURIComponent(env.CF_ZONE_ID)}/purge_cache {purge_everything}  (Bearer ${maskSecret(env.CF_API_TOKEN)})` : "• Sin credenciales de Cloudflare: no se purga la caché (hazlo a mano).");
  process.exit(0);
}

async function request(operation, url, init = {}) {
  try {
    const response = await fetch(url, { ...init, redirect: "manual", signal: AbortSignal.timeout(30_000) });
    const body = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, body };
  } catch (error) {
    fail(`Error de red en «${operation}» (${networkErrorCode(error)}).`);
  }
}
const coolifyHeaders = { authorization: `Bearer ${env.COOLIFY_TOKEN}`, accept: "application/json" };
const deadline = Date.now() + timeoutMs;

if (!verifyOnly) {
  // 1) Pedir el despliegue
  const start = await request("disparar despliegue", `${apiBase}/deploy?uuid=${encodeURIComponent(env.COOLIFY_APP_UUID)}&force=${force}`, { headers: coolifyHeaders });
  if (!start.ok) fail(`Coolify rechazó el despliegue (HTTP ${start.status}). Revisa URL, permisos del token y uuid.`);
  const deploymentUuid = start.body?.deployments?.[0]?.deployment_uuid;
  if (!isValidDeploymentUuid(deploymentUuid)) fail("Coolify respondió sin un deployment_uuid válido: no se puede seguir el estado.");
  console.log(`✓ Despliegue encolado (${deploymentUuid}).`);

  // 2) Sondear el estado
  let last = "";
  for (;;) {
    if (Date.now() > deadline) fail(`Tiempo agotado esperando el despliegue (último estado: ${last || "desconocido"}). Mira el panel de Coolify.`);
    await sleep(pollMs);
    const state = await request("consultar estado", `${apiBase}/deployments/${encodeURIComponent(deploymentUuid)}`, { headers: coolifyHeaders });
    if (!state.ok) { console.log(`  (consulta de estado HTTP ${state.status}, reintento)`); continue; }
    const { kind, message } = classifyStatus(state.body?.status);
    if (message !== last) { console.log(`  estado: ${message}`); last = message; }
    if (kind === "done") break;
    if (kind === "failed") fail("El despliegue falló o fue cancelado. Revisa los logs en Coolify; vuelta atrás: redesplegar la imagen anterior.");
  }
}

// 3) Esperar la salud en producción (200 exacto, sin seguir redirecciones, JSON {"status":"ok"})
for (;;) {
  if (Date.now() > deadline) fail(`${healthUrl} no respondió sano a tiempo.`);
  try {
    const response = await fetch(healthUrl, { redirect: "manual", signal: AbortSignal.timeout(10_000), headers: { "user-agent": "edav-deploy/1.0" } });
    const body = await response.json().catch(() => null);
    if (isHealthy(response.status, body)) break;
  } catch { /* aún no responde */ }
  await sleep(healthPollMs);
}
console.log(`✓ ${healthUrl} responde 200 con status ok.`);

// 4) Purga de Cloudflare
if (purge) {
  const result = await request("purgar Cloudflare", `${cloudflareBase}/client/v4/zones/${encodeURIComponent(env.CF_ZONE_ID)}/purge_cache`, {
    method: "POST", headers: { authorization: `Bearer ${env.CF_API_TOKEN}`, "content-type": "application/json" }, body: JSON.stringify({ purge_everything: true }),
  });
  if (!result.ok || result.body?.success === false) fail(`Cloudflare no purgó la caché (HTTP ${result.status}). Purga a mano desde el panel.`);
  console.log("✓ Caché de Cloudflare purgada (purge_everything).");
} else {
  console.log("• Sin CF_ZONE_ID/CF_API_TOKEN: no se purgó la caché de Cloudflare.");
}
console.log(`Siguiente: npm run smoke -- ${site} y node scripts/csp-check.mjs ${site}`);
