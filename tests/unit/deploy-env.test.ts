import { execFile } from "node:child_process";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { classifyStatus, isHealthy, isValidDeploymentUuid, maskSecret, mergeWithProcessEnv, missingKeys, networkErrorCode, parseEnv, parseTimeoutMin, redact, validateOrigin } from "../../scripts/lib/deploy-env.mjs";

describe("parseEnv", () => {
  it("lee claves, ignora comentarios y líneas vacías y quita comillas", () => {
    const values = parseEnv(`# comentario\n\nA=1\nexport B = "dos palabras"\nC='x'\nD=valor # nota\nE=\n`);
    expect(values).toEqual({ A: "1", B: "dos palabras", C: "x", D: "valor", E: "" });
  });

  it("tolera CRLF y BOM, y conserva los '=' del valor", () => {
    expect(parseEnv("﻿T=abc=def\r\nU=1\r\n")).toEqual({ T: "abc=def", U: "1" });
  });
});

// Las credenciales reales del usuario (variables de entorno de Windows) nunca llegan al script bajo prueba.
const isolatedEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(COOLIFY_|CF_)/.test(key)));

describe("mergeWithProcessEnv", () => {
  it("el archivo manda y el entorno solo rellena claves conocidas que falten o estén vacías", () => {
    const merged = mergeWithProcessEnv(
      { COOLIFY_URL: "https://archivo", COOLIFY_TOKEN: "" },
      { COOLIFY_URL: "https://entorno", COOLIFY_TOKEN: "t", COOLIFY_APP_UUID: "u", CF_ZONE_ID: "z", PATH: "x" },
    );
    expect(merged).toEqual({ COOLIFY_URL: "https://archivo", COOLIFY_TOKEN: "t", COOLIFY_APP_UUID: "u", CF_ZONE_ID: "z" });
  });
});

describe("missingKeys", () => {
  it("lista las claves obligatorias ausentes o vacías", () => {
    expect(missingKeys({ COOLIFY_URL: "https://x", COOLIFY_TOKEN: "" })).toEqual(["COOLIFY_TOKEN", "COOLIFY_APP_UUID"]);
    expect(missingKeys({ COOLIFY_URL: "a", COOLIFY_TOKEN: "b", COOLIFY_APP_UUID: "c" })).toEqual([]);
  });
});

describe("maskSecret y redact", () => {
  it("no revela ningún carácter del secreto", () => {
    const secret = "1|supersecreto";
    expect(maskSecret(secret)).not.toContain("secreto");
    expect(maskSecret(secret)).not.toContain("1|");
    expect(maskSecret(undefined)).toBe("(vacío)");
  });

  it("redact tapa los secretos dentro de un mensaje", () => {
    expect(redact("fallo con Bearer abcd1234 en abcd1234", ["abcd1234", undefined])).toBe("fallo con Bearer ****** en ******");
  });
});

describe("validadores de despliegue", () => {
  it("validateOrigin acepta solo orígenes https (o http local) sin credenciales, ruta, query ni fragmento", () => {
    expect(validateOrigin("https://edav.com.co")).toBe("https://edav.com.co");
    expect(validateOrigin("https://edav.com.co/")).toBe("https://edav.com.co");
    expect(validateOrigin("http://127.0.0.1:3111")).toBe("http://127.0.0.1:3111");
    expect(validateOrigin("http://localhost:3000")).toBe("http://localhost:3000");
    for (const bad of ["http://edav.com.co", "https://u:p@x.com", "https://x.com/?t=1", "https://x.com/?", "https://x.com/#f", "https://x.com/ruta", "ftp://x.com", "no es url", ""]) {
      expect(validateOrigin(bad), bad).toBeNull();
    }
  });

  it("parseTimeoutMin exige un número finito > 0", () => {
    expect(parseTimeoutMin("15")).toBe(900_000);
    expect(parseTimeoutMin("0.5")).toBe(30_000);
    for (const bad of ["0", "-1", "abc", "NaN", "Infinity", "", "1e9", "99999", undefined]) expect(parseTimeoutMin(bad), String(bad)).toBeNull();
  });

  it("networkErrorCode solo devuelve códigos de la lista blanca, nunca el mensaje", () => {
    expect(networkErrorCode(Object.assign(new TypeError("fetch failed MARCADOR"), { cause: { code: "ECONNREFUSED" } }))).toBe("ECONNREFUSED");
    expect(networkErrorCode(new Error("boom MARCADOR"))).toBe("error de red");
    expect(networkErrorCode(Object.assign(new Error("x"), { cause: { code: "MARCADOR" } }))).toBe("error de red");
    expect(networkErrorCode(new DOMException("t", "TimeoutError"))).toBe("tiempo agotado");
  });

  it("isValidDeploymentUuid y classifyStatus no dejan pasar texto arbitrario", () => {
    expect(isValidDeploymentUuid("abcd1234-ef56")).toBe(true);
    for (const bad of ["", "corto", "con espacio y MARCADOR", "a".repeat(65), "x/../y12345", 5, null]) expect(isValidDeploymentUuid(bad)).toBe(false);
    expect(classifyStatus("finished").kind).toBe("done");
    expect(classifyStatus("in_progress").kind).toBe("pending");
    expect(classifyStatus("cancelled-by-user").kind).toBe("failed");
    const unknown = classifyStatus("MARCADOR raro");
    expect(unknown.kind).toBe("unknown");
    expect(unknown.message).not.toContain("MARCADOR");
  });

  it("isHealthy exige 200 y {status:'ok'}", () => {
    expect(isHealthy(200, { status: "ok" })).toBe(true);
    expect(isHealthy(200, { status: "degraded" })).toBe(false);
    expect(isHealthy(200, null)).toBe(false);
    expect(isHealthy(301, { status: "ok" })).toBe(false);
    expect(isHealthy(204, { status: "ok" })).toBe(false);
  });
});

/** Ejecuta scripts/deploy-coolify.mjs contra servidores locales simulados (nunca contra Coolify/Cloudflare reales). */
describe("scripts/deploy-coolify.mjs (servidores simulados)", { timeout: 30_000 }, () => {
  const MARK = "MARCADOR-SINTETICO-7f3a";
  const TOKEN = "tok-sintetico-secreto-91c2";
  const CF_TOKEN = "cf-sintetico-secreto-44aa";
  const script = path.join(process.cwd(), "scripts", "deploy-coolify.mjs");
  const hits: string[] = [];
  let server: http.Server;
  let origin = "";
  let dir = "";
  let health: { status: number; body: unknown; headers?: Record<string, string> } = { status: 200, body: { status: "ok" } };
  let deployBody: unknown = { deployments: [{ deployment_uuid: "dep-12345678" }] };
  let statuses: string[] = ["finished"];

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      hits.push(`${req.method} ${req.url}`);
      const send = (status: number, body: unknown, headers: Record<string, string> = {}) => { res.writeHead(status, { "content-type": "application/json", ...headers }); res.end(JSON.stringify(body)); };
      if (req.url?.startsWith("/api/v1/deploy?")) return send(200, deployBody);
      if (req.url?.startsWith("/api/v1/deployments/")) return send(200, { status: statuses.length > 1 ? statuses.shift() : statuses[0] });
      if (req.url === "/api/health/") return send(health.status, health.body, health.headers);
      if (req.url?.includes("/purge_cache")) return send(200, { success: true });
      send(404, {});
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    dir = await mkdtemp(path.join(tmpdir(), "edav-deploy-"));
  });
  afterAll(() => new Promise<void>((done) => server.close(() => done())));
  beforeEach(() => {
    hits.length = 0;
    health = { status: 200, body: { status: "ok" } };
    deployBody = { deployments: [{ deployment_uuid: "dep-12345678" }] };
    statuses = ["finished"];
  });

  async function run(args: string[], envText?: string) {
    const file = path.join(dir, `env-${Math.random().toString(36).slice(2)}.env`);
    await writeFile(file, envText ?? `COOLIFY_URL=${origin}\nCOOLIFY_TOKEN=${TOKEN}\nCOOLIFY_APP_UUID=app-uuid-1\nCF_ZONE_ID=zona1\nCF_API_TOKEN=${CF_TOKEN}\n`);
    return new Promise<{ code: number; out: string }>((resolve) => {
      execFile(process.execPath, [script, ...args], { env: { ...isolatedEnv(), COOLIFY_ENV_FILE: file, EDAV_DEPLOY_POLL_MS: "20", EDAV_CF_API_BASE: origin }, timeout: 20_000 }, (error, stdout, stderr) => {
        resolve({ code: error ? ((error as { code?: number }).code ?? 1) : 0, out: `${stdout}\n${stderr}` });
      });
    });
  }
  const clean = (out: string) => { for (const secret of [MARK, TOKEN, CF_TOKEN, "secreto@", "user:"]) expect(out).not.toContain(secret); };

  it("--site inválido (también con --dry-run): error sin repetir la entrada y sin peticiones", async () => {
    for (const site of [`https://user:secreto@x.com/?t=${MARK}`, `http://x.com/?t=${MARK}`, `https://x.com/${MARK}`, `${MARK}`, `https://x.com/#${MARK}`]) {
      const result = await run(["--dry-run", "--site", site]);
      expect(result.code).toBe(1);
      clean(result.out);
    }
    expect(hits).toEqual([]);
  });

  it("--dry-run imprime solo el origen validado y enmascara los tokens", async () => {
    const result = await run(["--dry-run", "--site", "https://edav.com.co/"]);
    expect(result.code).toBe(0);
    expect(result.out).toContain("https://edav.com.co/api/health/");
    clean(result.out);
  });

  it("--timeout-min inválido falla antes de la primera petición", async () => {
    for (const value of ["0", "-3", "abc", "NaN", "Infinity"]) {
      const result = await run(["--site", origin, "--timeout-min", value]);
      expect(result.code, value).toBe(1);
      clean(result.out);
    }
    expect(hits).toEqual([]);
  });

  it("COOLIFY_URL con http no local se rechaza antes de enviar Authorization", async () => {
    const result = await run(["--site", origin], `COOLIFY_URL=http://coolify.ejemplo.invalid\nCOOLIFY_TOKEN=${TOKEN}\nCOOLIFY_APP_UUID=a\n`);
    expect(result.code).toBe(1);
    clean(result.out);
    expect(hits).toEqual([]);
  });

  it("error de red: operación + código controlado, sin error.message", async () => {
    const result = await run(["--site", origin], `COOLIFY_URL=http://127.0.0.1:1\nCOOLIFY_TOKEN=${TOKEN}\nCOOLIFY_APP_UUID=a\n`);
    expect(result.code).toBe(1);
    expect(result.out).toMatch(/Error de red en «disparar despliegue» \((ECONNREFUSED|error de red)\)/);
    expect(result.out).not.toMatch(/fetch failed/);
    clean(result.out);
  });

  it("deployment_uuid inválido: se rechaza sin eco del valor", async () => {
    deployBody = { deployments: [{ deployment_uuid: `uuid con ${MARK}` }] };
    const result = await run(["--site", origin]);
    expect(result.code).toBe(1);
    clean(result.out);
    expect(hits.filter((hit) => hit.includes("/deployments/"))).toEqual([]);
  });

  it("estado desconocido: mensaje fijo, sin eco; luego salud y purga", async () => {
    statuses = [`${MARK} raro`, "finished"];
    const result = await run(["--site", origin]);
    expect(result.code, result.out).toBe(0);
    expect(result.out).toContain("estado no reconocido");
    clean(result.out);
    expect(hits.filter((hit) => hit.startsWith("POST") && hit.includes("purge_cache"))).toHaveLength(1);
  });

  it("estado fallido termina con error local", async () => {
    statuses = ["failed"];
    const result = await run(["--site", origin]);
    expect(result.code).toBe(1);
    expect(hits.some((hit) => hit.includes("purge_cache"))).toBe(false);
  });

  it("salud: 200 con status distinto de ok, o una redirección, no declara sano ni purga", async () => {
    for (const bad of [{ status: 200, body: { status: "degraded" } }, { status: 200, body: "<html>" }, { status: 302, body: { status: "ok" }, headers: { location: `${origin}/api/health/` } }]) {
      health = bad;
      hits.length = 0;
      const result = await run(["--verify-only", "--site", origin, "--timeout-min", "0.02"]);
      expect(result.code).toBe(1);
      expect(result.out).not.toContain("responde 200");
      expect(hits.some((hit) => hit.includes("purge_cache"))).toBe(false);
      expect(hits.some((hit) => hit.includes("/api/v1/deploy"))).toBe(false);
    }
  });

  it("--verify-only no dispara despliegue: espera salud y purga", async () => {
    const result = await run(["--verify-only", "--site", origin]);
    expect(result.code).toBe(0);
    clean(result.out);
    expect(hits.some((hit) => hit.includes("/api/v1/"))).toBe(false);
    expect(hits.filter((hit) => hit.includes("purge_cache"))).toHaveLength(1);
  });
});
