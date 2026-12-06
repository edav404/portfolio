import { resolveServiceSlug, serviceLabel } from "@/content/services";
import type { ContactErrorCode } from "@/content/contact-errors";
import { describeSmtpError, EMAIL_RE, getMailConfig, sendMail } from "@/lib/server/mailer";
import { clientKey, createRateLimiter } from "@/lib/server/rate-limit";
import { isSameOriginRequest } from "@/lib/server/same-origin";
import { contactReturnUrl, MAX_CONTACT_BODY_BYTES, resolveLocale, wantsRedirect } from "@/lib/contact/native";

// Por IP (IPv6 agrupada por /64) y global (protege el SMTP aunque roten las IP).
const perIp = createRateLimiter({ name: "contact", limit: 5, windowMs: 10 * 60_000 });
const globalLimit = createRateLimiter({ name: "contact-global", limit: 40, windowMs: 60 * 60_000, maxKeys: 1 });
const GLOBAL_KEY = "all";

const MAX_BODY_BYTES = MAX_CONTACT_BODY_BYTES;
/** Tiempo máximo para recibir el cuerpo completo (frena clientes que envían muy despacio). */
const BODY_TIMEOUT_MS = 10_000;
const ALLOWED_TYPES = ["multipart/form-data", "application/x-www-form-urlencoded"];

/**
 * `message` en ES por compatibilidad con clientes antiguos: el texto exacto que devolvía cada rama
 * antes de los códigos (P4). El formulario actual traduce `code` con `ui.contactForm.errors`.
 */
const messages = {
  origin: "Origen no permitido.",
  rateLimitedIp: "Demasiados envíos. Intenta de nuevo en unos minutos.",
  rateLimitedGlobal: "El formulario está recibiendo demasiados mensajes. Escríbeme por WhatsApp.",
  unsupportedType: "Tipo de contenido no admitido.",
  tooLarge: "El mensaje es demasiado largo.",
  timeout: "La solicitud tardó demasiado.",
  badRequest: "Solicitud inválida.",
  invalidFields: "Revisa el nombre, correo y mensaje antes de enviar.",
  notConfigured: "El formulario aún no está conectado. Escríbeme por WhatsApp.",
  server: "No fue posible enviar el mensaje. Intenta por WhatsApp.",
} as const;

const noStore = { "Cache-Control": "no-store" };

type Reply = {
  /** Error: JSON `{ ok: false, code, message }` o, en envío nativo, 303 a la página de contacto con `?error=<code>`. */
  fail(code: ContactErrorCode, status: number, message: string, headers?: Record<string, string>): Response;
  /** Éxito: JSON `{ ok: true, message }` o 303 con `?enviado=1`. */
  success(message: string): Response;
  /** Una vez leído el formulario, fija el idioma de la redirección (campo oculto `locale`). */
  setLocale(field: unknown): void;
};

/**
 * Respuestas de la petición. `fetch` (con `Accept: application/json`, o sin `Accept` de navegador) recibe
 * JSON; un envío nativo sin JavaScript (`Accept: text/html`) recibe un 303 (ver lib/contact/native.ts).
 * Hasta leer el formulario el idioma sale del `Referer`.
 */
function createReply(request: Request): Reply {
  const native = wantsRedirect(request.headers.get("accept"));
  let locale = resolveLocale(null, request.headers.get("referer"));
  const redirect = (outcome: Parameters<typeof contactReturnUrl>[1]) =>
    new Response(null, { status: 303, headers: { ...noStore, Location: contactReturnUrl(locale, outcome) } });
  return {
    fail: (code, status, message, headers) =>
      native
        ? redirect({ ok: false, code })
        : Response.json({ ok: false, code, message }, { status, headers: { ...noStore, ...headers } }),
    success: (message) => (native ? redirect({ ok: true }) : Response.json({ ok: true, message }, { status: 200, headers: noStore })),
    setLocale: (field) => {
      locale = resolveLocale(field, request.headers.get("referer"));
    },
  };
}

type BodyResult = { ok: true; body: Uint8Array<ArrayBuffer> } | { ok: false; reason: "too-large" | "timeout" | "invalid" };

/**
 * Lee el cuerpo contando bytes (no confía en Content-Length): cancela si supera `max`
 * o si no termina de llegar en `timeoutMs`.
 */
async function readLimited(request: Request, max: number, timeoutMs: number): Promise<BodyResult> {
  if (!request.body) return { ok: true, body: new Uint8Array() };
  const reader = request.body.getReader();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    reader.cancel().catch(() => {});
  }, timeoutMs);

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (timedOut) return { ok: false, reason: "timeout" };
      if (done) break;
      total += value.byteLength;
      if (total > max) {
        await reader.cancel().catch(() => {});
        return { ok: false, reason: "too-large" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: timedOut ? "timeout" : "invalid" };
  } finally {
    clearTimeout(timer);
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, body };
}

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Campo de una línea: elimina también CR/LF y tabulaciones. */
function line(form: FormData, name: string, max: number): string {
  const value = form.get(name);
  return typeof value === "string" ? value.replace(CONTROL_CHARS, "").replace(/[\r\n\t]+/g, " ").trim().slice(0, max) : "";
}

/** Texto multilínea: conserva saltos de línea, normalizados a \n. */
function multiline(form: FormData, name: string, max: number): string {
  const value = form.get(name);
  return typeof value === "string" ? value.replace(CONTROL_CHARS, "").replace(/\r\n?/g, "\n").trim().slice(0, max) : "";
}

/**
 * INF-09: deja constancia de los 429 sin registrar IP ni datos del visitante.
 * Como mucho una línea por motivo y minuto, con el número de rechazos acumulados.
 */
const rejections = { ip: { count: 0, loggedAt: 0 }, global: { count: 0, loggedAt: 0 } };
function logRejection(reason: keyof typeof rejections) {
  const entry = rejections[reason];
  entry.count += 1;
  const now = Date.now();
  if (now - entry.loggedAt < 60_000) return;
  console.warn(`[contact] 429 por límite ${reason === "ip" ? "por IP" : "global"}: ${entry.count} rechazo(s) desde el último aviso.`);
  entry.loggedAt = now;
  entry.count = 0;
}

export async function POST(request: Request) {
  const { fail, success, setLocale } = createReply(request);
  // Antes del rate limit: un POST cross-site no debe gastar la cuota de la IP del visitante.
  if (!isSameOriginRequest(request)) return fail("origin", 403, messages.origin);

  const key = clientKey(request);
  const { ok, retryAfter } = perIp.check(key);
  if (!ok) {
    logRejection("ip");
    return fail("rate_limited", 429, messages.rateLimitedIp, { "Retry-After": String(retryAfter) });
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!ALLOWED_TYPES.some((type) => contentType.toLowerCase().startsWith(type))) return fail("invalid", 415, messages.unsupportedType);
  if (Number(request.headers.get("content-length") || 0) > MAX_BODY_BYTES) return fail("too_large", 413, messages.tooLarge);

  const raw = await readLimited(request, MAX_BODY_BYTES, BODY_TIMEOUT_MS);
  if (!raw.ok) {
    if (raw.reason === "too-large") return fail("too_large", 413, messages.tooLarge);
    if (raw.reason === "timeout") return fail("timeout", 408, messages.timeout);
    return fail("invalid", 400, messages.badRequest);
  }

  let form: FormData;
  try {
    form = await new Request(request.url, { method: "POST", headers: { "content-type": contentType }, body: raw.body }).formData();
  } catch {
    return fail("invalid", 400, messages.badRequest);
  }

  const localeField = form.get("locale");
  setLocale(typeof localeField === "string" ? localeField : null);

  // Honeypot: los bots rellenan el campo oculto; respondemos éxito sin enviar.
  if (line(form, "website", 200)) return success("Mensaje recibido.");

  const name = line(form, "name", 120);
  const email = line(form, "email", 254);
  // Acepta el slug (formulario nuevo) o la etiqueta antigua; cualquier otro valor se descarta.
  const serviceSlug = resolveServiceSlug(line(form, "service", 60));
  const service = (serviceSlug && serviceLabel(serviceSlug, "es")) || "Sin especificar";
  const message = multiline(form, "message", 5_000);

  if (name.length < 2 || !EMAIL_RE.test(email) || message.length < 20) {
    return fail("invalid", 422, messages.invalidFields);
  }

  const mail = getMailConfig();
  if (!mail.ok) return fail("not_configured", 503, messages.notConfigured);

  const global = globalLimit.check(GLOBAL_KEY);
  if (!global.ok) {
    logRejection("global");
    return fail("rate_limited", 429, messages.rateLimitedGlobal, { "Retry-After": String(global.retryAfter) });
  }

  try {
    await sendMail(mail.config, {
      subject: `Nuevo proyecto web — ${service}`,
      replyTo: email,
      text: `Nombre: ${name}\nCorreo: ${email}\nServicio: ${service}\n\nMensaje:\n${message}`,
    });
  } catch (error) {
    // El fallo es del SMTP, no del visitante: se devuelve el cupo global (el de la IP se mantiene
    // para que los reintentos en bucle sigan acotados).
    global.release();
    console.error(`[contact] Error SMTP: ${describeSmtpError(error)}`);
    return fail("server", 502, messages.server);
  }

  return success("Mensaje enviado correctamente.");
}
