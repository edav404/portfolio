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
import type { ContactErrorCode } from "@/content/contact-errors";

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
