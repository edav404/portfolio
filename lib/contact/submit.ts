/**
 * Envío compartido del formulario de contacto (web y SO). Mejora progresiva: con JavaScript ambos formularios
 * llaman a `submitContact()` (fetch con `Accept: application/json`); sin JavaScript el `<form method="post">`
 * se envía nativo y el servidor responde con una redirección (ver `lib/contact/native.ts`).
 * Módulo sin dependencias de React ni de servidor: lo usan los componentes cliente y los tests.
 */
import { isContactErrorCode, type ContactErrorCode } from "@/content/contact-errors";
import { format } from "@/content/format";

/** Endpoint del formulario (con barra final: `trailingSlash: true`). */
export const CONTACT_ENDPOINT = "/api/contact/";

export type WaitUnits = { second: string; seconds: string; minute: string; minutes: string };
export type ContactMessages = {
  errors: Readonly<Record<ContactErrorCode, string>>;
  generic: string;
  network: string;
  rateLimitedWait: string;
  waitUnits: WaitUnits;
};

/** `Retry-After` en segundos o como fecha HTTP. Devuelve segundos o `null`. */
export function parseRetryAfter(header: string | null, now: number = Date.now()): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);
  const date = Date.parse(header);
  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - now) / 1000));
}

export function waitText(seconds: number, units: WaitUnits): string {
  if (seconds < 60) return seconds <= 1 ? units.second : format(units.seconds, { n: seconds });
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1 ? units.minute : format(units.minutes, { n: minutes });
}

/** Mensaje para una respuesta de error: 429 con espera legible → espera; código conocido → su texto. */
export function failureMessage(response: { status: number; retryAfter: string | null; code?: unknown }, copy: ContactMessages, now?: number): string {
  const wait = response.status === 429 ? parseRetryAfter(response.retryAfter, now) : null;
  if (wait !== null) return format(copy.rateLimitedWait, { wait: waitText(wait, copy.waitUnits) });
  return isContactErrorCode(response.code) ? copy.errors[response.code] : copy.generic;
}

export type ContactResult = { ok: true } | { ok: false; message: string; aborted: boolean };

/**
 * Envía el formulario y devuelve el resultado ya traducido. No lanza: red caída → `copy.network`;
 * `signal` abortado → `{ ok: false, aborted: true }` (la UI debe ignorarlo). Cada interfaz conserva sus estados.
 */
export async function submitContact(
  body: FormData,
  copy: ContactMessages,
  options: { signal?: AbortSignal; fetcher?: typeof fetch } = {},
): Promise<ContactResult> {
  const { signal, fetcher = fetch } = options;
  try {
    const response = await fetcher(CONTACT_ENDPOINT, { method: "POST", body, signal, headers: { Accept: "application/json" } });
    const data: { code?: string } = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, aborted: false, message: failureMessage({ status: response.status, retryAfter: response.headers.get("Retry-After"), code: data.code }, copy) };
    }
    return { ok: true };
  } catch {
    // `fetch` lanza TypeError (mensaje técnico en inglés) cuando no hay red; AbortError al cancelar.
    return { ok: false, aborted: signal?.aborted === true, message: copy.network };
  }
}
