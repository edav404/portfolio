import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contactErrorCodes } from "@/content/contact-errors";
import { contactReturnUrl, localeFromReferer, resolveLocale, statusAnchor, wantsRedirect } from "@/lib/contact/native";
import { submitContact, type ContactMessages } from "@/lib/contact/submit";

describe("wantsRedirect: JSON frente a 303", () => {
  it("un envío nativo (Accept de navegador) redirige", () => {
    expect(wantsRedirect("text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")).toBe(true);
  });
  it("fetch con Accept: application/json, curl (*/*) y sin Accept reciben JSON", () => {
    expect(wantsRedirect("application/json")).toBe(false);
    expect(wantsRedirect("text/html, application/json")).toBe(false);
    expect(wantsRedirect("*/*")).toBe(false);
    expect(wantsRedirect(null)).toBe(false);
  });
});

describe("idioma y URL de vuelta", () => {
  it("el campo locale válido manda; si no, el Referer; si no, ES", () => {
    expect(resolveLocale("en", null)).toBe("en");
    expect(resolveLocale("fr", "https://edav.com.co/en/contact/")).toBe("en");
    expect(resolveLocale(null, "https://edav.com.co/contacto/")).toBe("es");
    expect(resolveLocale(undefined, "no es url")).toBe("es");
    expect(localeFromReferer("https://edav.com.co/en/os/")).toBe("en");
    expect(localeFromReferer("https://edav.com.co/english/")).toBe("es");
  });

  it("construye la ruta relativa del idioma con el estado y su ancla", () => {
    expect(contactReturnUrl("es", { ok: true })).toBe("/contacto/?enviado=1#estado-enviado");
    expect(contactReturnUrl("en", { ok: true })).toBe("/en/contact/?enviado=1#estado-enviado");
    expect(contactReturnUrl("en", { ok: false, code: "rate_limited" })).toBe("/en/contact/?error=rate_limited#estado-rate_limited");
    for (const code of contactErrorCodes) expect(statusAnchor({ ok: false, code })).toBe(`estado-${code}`);
  });
});

describe("/api/contact: respuesta nativa", () => {
  beforeEach(() => {
    for (const name of ["SMTP_HOST", "SMTP_PORT", "SMTP_SECURE", "SMTP_USER", "SMTP_PASS", "SMTP_FROM", "CONTACT_RECIPIENT"]) vi.stubEnv(name, "");
    vi.resetModules();
  });
  afterEach(() => vi.unstubAllEnvs());

  async function post(body: Record<string, string>, headers: Record<string, string>) {
    const { POST } = await import("@/app/api/contact/route");
    return POST(new Request("http://localhost:3000/api/contact/", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000", "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": "198.51.100.7", ...headers },
      body: new URLSearchParams(body).toString(),
    }));
  }

  it("Accept: text/html + campos inválidos → 303 al contacto del idioma con ?error", async () => {
    const response = await post({ locale: "en", name: "A" }, { accept: "text/html" });
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/en/contact/?error=invalid#estado-invalid");
  });

  it("sin campo locale usa el Referer", async () => {
    const response = await post({ name: "A" }, { accept: "text/html", referer: "http://localhost:3000/en/contact/" });
    expect(response.headers.get("location")).toBe("/en/contact/?error=invalid#estado-invalid");
  });

  it("honeypot nativo → 303 con ?enviado=1", async () => {
    const response = await post({ locale: "es", website: "bot" }, { accept: "text/html" });
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/contacto/?enviado=1#estado-enviado");
  });

  it("con Accept: application/json mantiene el JSON", async () => {
    const response = await post({ locale: "es", name: "A" }, { accept: "application/json" });
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ ok: false, code: "invalid" });
  });
});

describe("submitContact", () => {
  const copy: ContactMessages = {
    errors: Object.fromEntries(contactErrorCodes.map((code) => [code, `E:${code}`])) as ContactMessages["errors"],
    generic: "generic", network: "network", rateLimitedWait: "espera {wait}",
    waitUnits: { second: "1 segundo", seconds: "{n} segundos", minute: "1 minuto", minutes: "{n} minutos" },
  };
  const data = new FormData();

  it("pide JSON y devuelve ok", async () => {
    const fetcher = vi.fn(async () => Response.json({ ok: true }));
    expect(await submitContact(data, copy, { fetcher })).toEqual({ ok: true });
    expect(fetcher).toHaveBeenCalledWith("/api/contact/", expect.objectContaining({ method: "POST", headers: { Accept: "application/json" } }));
  });

  it("traduce el código de error y la espera de un 429", async () => {
    const bad = async () => Response.json({ code: "invalid" }, { status: 422 });
    expect(await submitContact(data, copy, { fetcher: bad })).toMatchObject({ ok: false, message: "E:invalid", aborted: false });
    const limited = async () => Response.json({ code: "rate_limited" }, { status: 429, headers: { "Retry-After": "30" } });
    expect(await submitContact(data, copy, { fetcher: limited })).toMatchObject({ message: "espera 30 segundos" });
  });

  it("sin red → network; abortado → aborted", async () => {
    const down = async () => { throw new TypeError("Failed to fetch"); };
    expect(await submitContact(data, copy, { fetcher: down })).toEqual({ ok: false, aborted: false, message: "network" });
    const controller = new AbortController();
    controller.abort();
    expect(await submitContact(data, copy, { fetcher: down, signal: controller.signal })).toMatchObject({ aborted: true });
  });
});

import { CONTACT_LIMITS, MAX_CONTACT_BODY_BYTES, cleanContactUrl, readContactStatus } from "@/lib/contact/native";

describe("estado en la query (hidratado)", () => {
  it("lee solo códigos conocidos y enviado=1", () => {
    expect(readContactStatus("?enviado=1")).toEqual({ ok: true });
    expect(readContactStatus("?error=rate_limited")).toEqual({ ok: false, code: "rate_limited" });
    expect(readContactStatus("?error=<script>")).toBeNull();
    expect(readContactStatus("?enviado=0")).toBeNull();
    expect(readContactStatus("")).toBeNull();
    expect(readContactStatus("?servicio=web&error=invalid")).toEqual({ ok: false, code: "invalid" });
  });
  it("limpia enviado/error y conserva el resto", () => {
    expect(cleanContactUrl("/contacto/", "?enviado=1")).toBe("/contacto/");
    expect(cleanContactUrl("/contacto/", "?servicio=web&error=invalid")).toBe("/contacto/?servicio=web");
  });
});

describe("tamaño del envío nativo", () => {
  const cjk = "漢".repeat(3000);
  const fields = { locale: "es", name: "Ana", email: "ana@example.com", service: "web", message: cjk, website: "" };
  it("multipart (enctype elegido) cabe en el límite; urlencoded no", async () => {
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) form.set(k, v);
    const multipart = new Uint8Array(await new Response(form).arrayBuffer()).byteLength;
    const urlencoded = new TextEncoder().encode(new URLSearchParams(fields).toString()).byteLength;
    expect(multipart).toBeLessThan(MAX_CONTACT_BODY_BYTES);
    expect(urlencoded).toBeGreaterThan(MAX_CONTACT_BODY_BYTES);
  });
  it("el mensaje máximo (5.000 CJK) cabe en multipart", async () => {
    const form = new FormData();
    form.set("message", "漢".repeat(CONTACT_LIMITS.message.max));
    form.set("name", "x".repeat(CONTACT_LIMITS.name.max));
    form.set("email", "x".repeat(CONTACT_LIMITS.email.max));
    const size = new Uint8Array(await new Response(form).arrayBuffer()).byteLength;
    expect(size).toBeLessThan(MAX_CONTACT_BODY_BYTES);
  });
});
