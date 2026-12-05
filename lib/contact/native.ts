/**
 * Envío nativo (sin JavaScript) del formulario de contacto. Lógica pura que usa `app/api/contact/route.ts`.
 *
 * Señal para distinguir `fetch` de un envío nativo: la cabecera `Accept`. `submitContact()` envía
 * `Accept: application/json`; un envío nativo del navegador pide `text/html`. Solo se redirige si
 * `Accept` incluye `text/html` y NO `application/json`; curl (`*` + `/*`), scripts y clientes sin `Accept`
 * siguen recibiendo el JSON de siempre.
 */
import { href } from "@/content/routes";
import { defaultLocale, locales, type Locale } from "@/content/types";
import { isContactErrorCode, type ContactErrorCode } from "@/content/contact-errors";

export type ContactOutcome = { ok: true } | { ok: false; code: ContactErrorCode };

export function wantsRedirect(accept: string | null): boolean {
  const value = (accept ?? "").toLowerCase();
  return value.includes("text/html") && !value.includes("application/json");
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** Idioma a partir del `Referer` (solo su ruta): `/en/...` → en. Sin referer válido, el idioma por defecto. */
export function localeFromReferer(referer: string | null): Locale {
  if (!referer) return defaultLocale;
  try {
    const { pathname } = new URL(referer);
    return pathname === "/en" || pathname.startsWith("/en/") ? "en" : defaultLocale;
  } catch {
    return defaultLocale;
  }
}

/** Idioma de la respuesta: campo oculto `locale` si es válido; si no, el del `Referer`. */
export function resolveLocale(field: unknown, referer: string | null): Locale {
  return isLocale(field) ? field : localeFromReferer(referer);
}

/** Ancla (id) del mensaje de estado en la página de contacto: `:target` lo muestra sin JavaScript. */
export function statusAnchor(outcome: ContactOutcome): string {
  return outcome.ok ? "estado-enviado" : `estado-${outcome.code}`;
}

/** Ruta relativa de vuelta a la página de contacto: `/contacto/?enviado=1#estado-enviado` o `?error=<code>`. */
export function contactReturnUrl(locale: Locale, outcome: ContactOutcome): string {
  const query = outcome.ok ? "enviado=1" : `error=${outcome.code}`;
  return `${href("contact", locale)}?${query}#${statusAnchor(outcome)}`;
}

/**
 * Límite del cuerpo de `/api/contact`. Ambos formularios se envían como `multipart/form-data` (`CONTACT_ENCTYPE`):
 * así el envío nativo pesa lo mismo que el de `fetch` (`FormData`). Con urlencoded, 3.000 caracteres CJK
 * ocupan ~27 KB (cada byte UTF-8 se escribe como `%XX`) frente a ~9,4 KB en multipart.
 */
export const MAX_CONTACT_BODY_BYTES = 20_000;
export const CONTACT_ENCTYPE = "multipart/form-data";

/** Restricciones HTML del formulario: reflejan la validación del servidor (`app/api/contact/route.ts`). */
export const CONTACT_LIMITS = {
  name: { min: 2, max: 120 },
  email: { max: 254 },
  message: { min: 20, max: 5_000 },
} as const;

/** Lee `?enviado=1` / `?error=<code>` (solo códigos conocidos). Cualquier otra cosa es `null`. */
export function readContactStatus(search: string): ContactOutcome | null {
  const params = new URLSearchParams(search);
  const error = params.get("error");
  if (isContactErrorCode(error)) return { ok: false, code: error };
  if (params.get("enviado") === "1") return { ok: true };
  return null;
}

/** Quita `enviado`, `error` y el hash de la URL conservando el resto (p. ej. `?servicio=`). */
export function cleanContactUrl(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  params.delete("enviado");
  params.delete("error");
  const rest = params.toString();
  return rest ? `${pathname}?${rest}` : pathname;
}
