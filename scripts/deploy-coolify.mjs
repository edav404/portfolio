#!/usr/bin/env node
/**
 * Despliegue por la API de Coolify + espera de salud en producción + purga opcional de Cloudflare.
 * Sin dependencias (fetch nativo). Runbook: docs/despliegue-fase6.md.
 *
 * Uso: npm run deploy -- [--site https://edav.com.co] [--dry-run] [--force] [--timeout-min 15]
 *
 * Lee `private/coolify.env` (ignorado por git): COOLIFY_URL, COOLIFY_TOKEN, COOLIFY_APP_UUID y, opcionales,
 * CF_ZONE_ID y CF_API_TOKEN (permiso "Cache Purge" limitado a la zona). Nunca imprime valores secretos.
 *
 * Supuestos sobre la API v4 de Coolify (https://coolify.io/docs/api-reference), a confirmar en el primer uso real:
 * - Disparar: `GET {COOLIFY_URL}/api/v1/deploy?uuid=<app>&force=<bool>` con `Authorization: Bearer <token>`;
 *   responde `{ deployments: [{ message, resource_uuid, deployment_uuid }] }`.
 * - Estado: `GET {COOLIFY_URL}/api/v1/deployments/<deployment_uuid>` → `{ status }` con valores como
 *   queued, in_progress, finished, failed, cancelled-by-user (se tratan failed/error/cancelled* como fallo).
 * - Cloudflare: `POST https://api.cloudflare.com/client/v4/zones/<zone>/purge_cache` con `{ purge_everything: true }`.
 */
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { maskSecret, missingKeys, parseEnv, redact } from "./lib/deploy-env.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = process.env.COOLIFY_ENV_FILE ? resolve(process.env.COOLIFY_ENV_FILE) : resolve(root, "private", "coolify.env");
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const dryRun = flag("--dry-run");
const force = flag("--force");
const site = option("--site", "https://edav.com.co").replace(/\/+$/, "");
const timeoutMs = Number(option("--timeout-min", "15")) * 60_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (message) => { console.error(`✗ ${message}`); process.exit(1); };

let text;
try { text = await readFile(envPath, "utf8"); } catch { fail("Falta private/coolify.env (ignorado por git). Claves: COOLIFY_URL, COOLIFY_TOKEN, COOLIFY_APP_UUID; opcionales CF_ZONE_ID y CF_API_TOKEN. Ver docs/despliegue-fase6.md."); }
const env = parseEnv(text);
const missing = missingKeys(env);
if (missing.length) fail(`En private/coolify.env faltan o están vacías: ${missing.join(", ")}.`);
let coolify;
try { coolify = new URL(env.COOLIFY_URL); } catch { fail("COOLIFY_URL no es una URL válida (p. ej. https://coolify.ejemplo.com)."); }
if (!/^https?:$/.test(coolify.protocol)) fail("COOLIFY_URL debe ser http(s).");
const apiBase = `${coolify.origin}/api/v1`;
const purge = Boolean(env.CF_ZONE_ID && env.CF_API_TOKEN);
const secrets = [env.COOLIFY_TOKEN, env.CF_API_TOKEN];

if (dryRun) {
  console.log("Modo --dry-run: no se llama a ninguna API.");
  console.log(`1. GET ${apiBase}/deploy?uuid=${env.COOLIFY_APP_UUID}&force=${force}  (Bearer ${maskSecret(env.COOLIFY_TOKEN)})`);
  console.log(`2. Sondear GET ${apiBase}/deployments/<deployment_uuid> hasta finished/failed (timeout ${timeoutMs / 60_000} min)`);
  console.log(`3. Esperar 200 en ${site}/api/health/`);
  console.log(purge ? `4. POST https://api.cloudflare.com/client/v4/zones/${env.CF_ZONE_ID}/purge_cache {purge_everything}  (Bearer ${maskSecret(env.CF_API_TOKEN)})` : "4. Sin credenciales de Cloudflare: no se purga la caché (hazlo a mano).");
  process.exit(0);
}

async function request(url, init = {}) {
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
    const body = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, body };
  } catch (error) {
    fail(redact(`Error de red con ${new URL(url).host}: ${error?.message ?? error}`, secrets));
  }
}
const coolifyHeaders = { authorization: `Bearer ${env.COOLIFY_TOKEN}`, accept: "application/json" };
const deadline = Date.now() + timeoutMs;

// 1) Pedir el despliegue
const start = await request(`${apiBase}/deploy?uuid=${encodeURIComponent(env.COOLIFY_APP_UUID)}&force=${force}`, { headers: coolifyHeaders });
if (!start.ok) fail(`Coolify rechazó el despliegue (HTTP ${start.status}). Revisa URL, permisos del token y uuid.`);
const deploymentUuid = start.body?.deployments?.[0]?.deployment_uuid;
if (!deploymentUuid) fail("Coolify respondió sin deployment_uuid: no se puede seguir el estado.");
console.log(`✓ Despliegue encolado (${deploymentUuid}).`);

// 2) Sondear el estado
let last = "";
for (;;) {
  if (Date.now() > deadline) fail(`Tiempo agotado esperando el despliegue (último estado: ${last || "desconocido"}). Mira el panel de Coolify.`);
  await sleep(10_000);
  const state = await request(`${apiBase}/deployments/${deploymentUuid}`, { headers: coolifyHeaders });
  if (!state.ok) { console.log(`  (consulta de estado HTTP ${state.status}, reintento)`); continue; }
  const status = String(state.body?.status ?? "").toLowerCase();
  if (status !== last) { console.log(`  estado: ${status || "?"}`); last = status; }
  if (status === "finished") break;
  if (/^(failed|error|cancelled)/.test(status)) fail(`El despliegue terminó en «${status}». Revisa los logs en Coolify; vuelta atrás: redesplegar la imagen anterior.`);
}

// 3) Esperar la salud en producción
for (;;) {
  if (Date.now() > deadline) fail(`${site}/api/health/ no respondió 200 a tiempo.`);
  try {
    const response = await fetch(`${site}/api/health/`, { signal: AbortSignal.timeout(10_000), headers: { "user-agent": "edav-deploy/1.0" } });
    if (response.ok) break;
  } catch { /* aún no responde */ }
  await sleep(5_000);
}
console.log(`✓ ${site}/api/health/ responde 200.`);

// 4) Purga de Cloudflare
if (purge) {
  const result = await request(`https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(env.CF_ZONE_ID)}/purge_cache`, {
    method: "POST", headers: { authorization: `Bearer ${env.CF_API_TOKEN}`, "content-type": "application/json" }, body: JSON.stringify({ purge_everything: true }),
  });
  if (!result.ok || result.body?.success === false) fail(`Cloudflare no purgó la caché (HTTP ${result.status}). Purga a mano desde el panel.`);
  console.log("✓ Caché de Cloudflare purgada (purge_everything).");
} else {
  console.log("• Sin CF_ZONE_ID/CF_API_TOKEN: no se purgó la caché de Cloudflare.");
}
console.log("Siguiente: npm run smoke -- " + site + " y node scripts/csp-check.mjs " + site);
