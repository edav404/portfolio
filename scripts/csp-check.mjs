#!/usr/bin/env node
/**
 * Verifica la CSP (next.config.ts) contra el build standalone real: carga las vistas principales con Edge/Chrome
 * headless (CDP, sin dependencias), captura los eventos `securitypolicyviolation` y los errores de consola, y en
 * /os/ ejercita el asistente (ClippyJS), el audio y el protector de pantalla.
 *
 * Uso:  node scripts/csp-check.mjs [baseUrl] [--serve]
 * Remoto: `node scripts/csp-check.mjs https://edav.com.co` (sin --serve; --serve solo vale con una URL local).
 *   --serve   arranca `.next/standalone/server.js` en 127.0.0.1:3131 (copia `public` y `.next/static`) y lo detiene.
 * Navegador: E2E_BROWSER (o Edge/Chrome del sistema); E2E_NO_SANDBOX añade --no-sandbox. Código 1 si hay violaciones
 * o si la cabecera no es `Content-Security-Policy` (enforcement), salvo con CSP_ALLOW_REPORT_ONLY=1.
 */
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = process.env.E2E_ROOT ?? resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const serve = args.includes("--serve");
const base = (args.find((a) => a.startsWith("http")) ?? "http://127.0.0.1:3131").replace(/\/+$/, "");
if (serve && !/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(base)) { console.error("--serve solo es compatible con una URL local (127.0.0.1 o localhost)."); process.exit(1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let server = null;
async function startServer() {
  const dir = join(root, ".next", "standalone");
  if (!existsSync(join(dir, "server.js"))) throw new Error("Falta .next/standalone/server.js: ejecuta `npm run build`.");
  cpSync(join(root, "public"), join(dir, "public"), { recursive: true });
  cpSync(join(root, ".next", "static"), join(dir, ".next", "static"), { recursive: true });
  const url = new URL(base);
  server = spawn(process.execPath, ["server.js"], { cwd: dir, env: { ...process.env, PORT: url.port || "3131", HOSTNAME: url.hostname, NODE_ENV: "production" }, stdio: "ignore" });
  for (let i = 0; i < 100; i++) { try { if ((await fetch(`${base}/os/`)).ok) return; } catch { /* aún no */ } await sleep(200); }
  throw new Error("El servidor standalone no arrancó.");
}
const stopServer = () => { try { server?.kill(); } catch { /* ya detenido */ } };

function findBrowser() {
  const candidates = [process.env.E2E_BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/microsoft-edge"].filter(Boolean);
  const found = candidates.find((c) => existsSync(c));
  if (!found) throw new Error("No hay Edge/Chrome: define E2E_BROWSER.");
  return found;
}

async function launch() {
  const profile = mkdtempSync(join(tmpdir(), "csp-check-"));
  const port = 9600;
  const proc = spawn(findBrowser(), ["--headless=new", "--disable-gpu", "--no-first-run", ...(process.env.E2E_NO_SANDBOX ? ["--no-sandbox"] : []), `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, "--window-size=1280,800", "about:blank"], { stdio: "ignore" });
  let targets;
  for (let i = 0; i < 100; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(100); } }
  if (!targets) throw new Error("El navegador no abrió el puerto de depuración.");
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0; const pending = new Map(); const listeners = [];
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method) listeners.forEach((l) => l(m)); });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const until = async (expr, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(expr)) return true; } catch { /* transición */ } await sleep(80); } return false; };
  const logs = [];
  listeners.push((m) => {
    if (m.method === "Runtime.consoleAPICalled" && ["error", "assert"].includes(m.params.type)) logs.push(`[console.${m.params.type}] ${m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300)}`);
    if (m.method === "Runtime.exceptionThrown") logs.push(`[exception] ${(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300)}`);
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") logs.push(`[log.error] ${m.params.entry.text.slice(0, 200)} ${m.params.entry.url ?? ""}`);
    if (m.method === "Network.loadingFailed" && m.params.blockedReason) logs.push(`[bloqueado:${m.params.blockedReason}] ${m.params.requestId}`);
  });
  for (const domain of ["Page", "Runtime", "Log", "Network"]) await send(`${domain}.enable`);
  // Listener previo a cualquier script de la página: guarda cada violación en window.__csp.
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `Object.defineProperty(document, 'hidden', { get: () => false }); window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.effectiveDirective + ' | ' + e.blockedURI + ' | ' + e.sourceFile + ':' + e.lineNumber + ' | ' + (e.sample || '')));` });
  const goto = async (url) => { await send("Page.navigate", { url }); await sleep(300); await until("document.readyState === 'complete'"); await sleep(1200); };
  const close = async () => { try { ws.close(); } catch { /* cerrado */ } proc.kill(); await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch { /* perfil en uso */ } };
  return { ev, until, logs, goto, close };
}

const PAGES = ["/", "/proyectos/", "/proyectos/vaulto/", "/contacto/", "/sobre-mi/", "/ahora/", "/blog/", "/os/", "/os/proyectos/vaulto/", "/en/"];
const click = (b, sel) => b.ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) throw new Error('sin ${sel.replace(/'/g, "")}'); el.click(); return true; })()`);
const results = [];
let failed = false;

async function visit(b, path, extra) {
  b.logs.length = 0;
  await b.goto(base + path);
  const notes = [];
  if (extra) notes.push(...(await extra(b)));
  const violations = JSON.parse(await b.ev("JSON.stringify(window.__csp ?? [])"));
  // Sin claves de Last.fm /api/lastfm/ responde 502 (local) o 503 (CI): es un error HTTP, no de la CSP.
  const problems = [...violations.map((v) => `[csp] ${v}`), ...b.logs.filter((l) => !/status of 50[23] .*\/api\/lastfm\//.test(l))];
  if (problems.length) failed = true;
  results.push({ path, ok: problems.length === 0, notes, problems });
}

/** /os/: asistente (sprites y sonidos empaquetados en el JS: sin red), audio (Web Audio), terminal y protector. */
async function osExtras(b) {
  const notes = [];
  const clippy = await b.until("!!document.querySelector('.os-agent-native .clippy, .os-agent-native')", 15000);
  notes.push(`asistente ${clippy ? "montado" : "NO montado"}`);
  if (!clippy) failed = true;
  const bg = await b.ev("(() => { for (const el of document.querySelectorAll('.os-agent-native, .os-agent-native *')) { const v = getComputedStyle(el).backgroundImage; if (v && v !== 'none') return v.slice(0, 30); } return ''; })()");
  notes.push(`sprite: ${bg || "sin imagen de fondo"}`);
  // Audio: el contexto Web Audio y un <audio> con data:/blob: no deben dispararse contra media-src.
  notes.push(`audio: ${await b.ev("(async () => { try { const a = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA='); a.muted = true; await a.play().catch(() => {}); return 'data: ok'; } catch (e) { return 'error ' + e; } })()")}`);
  try {
    await click(b, '[data-icon="terminal"]');
    if (!(await b.until("!!document.getElementById('os-terminal-command')", 10000))) throw new Error("terminal no abrió");
    await b.ev(`(() => { const i = document.getElementById('os-terminal-command'); i.value = 'screensaver'; i.form.requestSubmit(); return true; })()`);
    const saver = await b.until("!!document.querySelector('.os-screensaver')", 10000);
    notes.push(`protector ${saver ? "activo" : "NO activo"}`);
    if (!saver) failed = true;
    await sleep(1500);
  } catch (e) { notes.push(`terminal/protector: ${e.message}`); failed = true; }
  return notes;
}

let browser;
try {
  if (serve) await startServer();
  const head = await fetch(base + "/");
  const enforced = head.headers.get("content-security-policy");
  const reportOnly = head.headers.get("content-security-policy-report-only");
  console.log(enforced ? "Cabecera: Content-Security-Policy (enforcement)" : reportOnly ? "Cabecera: Content-Security-Policy-Report-Only" : "Cabecera: SIN CSP");
  console.log(enforced ?? reportOnly ?? "");
  if (!enforced && process.env.CSP_ALLOW_REPORT_ONLY !== "1") failed = true;
  browser = await launch();
  // Autocomprobación: la CSP debe bloquear una imagen de un origen ajeno (si no, el recorrido no prueba nada).
  await browser.goto(base + "/");
  await browser.ev("(() => { const i = new Image(); i.src = 'https://csp-selftest.invalid/x.png'; document.body.append(i); return true; })()");
  await sleep(500);
  const probe = JSON.parse(await browser.ev("JSON.stringify(window.__csp ?? [])"));
  console.log(probe.some((v) => v.startsWith("img-src")) ? "Autocomprobación: la CSP bloquea orígenes ajenos" : "Autocomprobación: FALLA, no se detectó la violación de prueba");
  if (!probe.some((v) => v.startsWith("img-src"))) failed = true;
  for (const p of PAGES) await visit(browser, p, p === "/os/" ? osExtras : undefined);
  for (const r of results) {
    console.log(`${r.ok ? "OK  " : "FAIL"} ${r.path}${r.notes.length ? "  (" + r.notes.join("; ") + ")" : ""}`);
    for (const p of r.problems) console.log(`       ${p}`);
  }
} catch (e) {
  console.error(e.message);
  failed = true;
} finally {
  await browser?.close();
  stopServer();
}
console.log(failed ? "\nCSP: HAY PROBLEMAS" : "\nCSP: limpia en todas las vistas");
process.exit(failed ? 1 : 0);
