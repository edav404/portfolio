/**
 * Equivalencia de rutas entre el modo web y el modo escritorio (EDAV OS) y cookie de preferencia.
 *
 * Módulo puro y apto para cliente: no importa el catálogo. El índice se construye en el servidor
 * con `modeIndex` (lib/mode-index.ts) y llega por props, igual que `languageIndex`.
 */
import { canonicalPath, href, hrefFor } from "@/content/routes";
import type { Locale } from "@/content/types";

export type Mode = "web" | "os";

/** Cookie solo de preferencia (no redirige ni cambia el HTML servido). */
export const MODE_COOKIE = "edav_mode";
const YEAR_SECONDS = 60 * 60 * 24 * 365;

export type ModeIndex = {
  /** Ruta web canónica → ruta del SO equivalente. */
  toOs: Record<string, string>;
  /** Ruta del SO canónica → ruta web equivalente. */
  toWeb: Record<string, string>;
};

/** Portada y proyectos del catálogo (`slugs`) en ambos modos, en el idioma `locale`. */
export function buildModeIndex(locale: Locale, slugs: readonly string[]): ModeIndex {
  const toOs: Record<string, string> = { [href("home", locale)]: href("os", locale) };
  const toWeb: Record<string, string> = { [href("os", locale)]: href("home", locale) };
  for (const slug of slugs) {
    const web = hrefFor({ route: "project", params: { slug } }, locale);
    const os = hrefFor({ route: "osProject", params: { slug } }, locale);
    toOs[web] = os;
    toWeb[os] = web;
  }
  return { toOs, toWeb };
}

/** Destino al cambiar de modo desde `pathname`; sin equivalente, la raíz del otro modo. */
export function modeTarget(pathname: string, locale: Locale, index: ModeIndex, to: Mode): string {
  const map = to === "os" ? index.toOs : index.toWeb;
  const fallback = to === "os" ? href("os", locale) : href("home", locale);
  return map[canonicalPath(pathname) ?? pathname] ?? fallback;
}

/** Valor de `document.cookie` para guardar la preferencia (1 año, `SameSite=Lax`). */
export function modeCookie(mode: Mode): string {
  return `${MODE_COOKIE}=${mode}; path=/; max-age=${YEAR_SECONDS}; SameSite=Lax`;
}

/** Guarda la preferencia (solo cliente). */
export function rememberMode(mode: Mode): void {
  document.cookie = modeCookie(mode);
}

/** Preferencia guardada en una cadena `document.cookie`, o `null`. */
export function readMode(cookies: string): Mode | null {
  const match = cookies.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${MODE_COOKIE}=`));
  const value = match?.slice(MODE_COOKIE.length + 1);
  return value === "web" || value === "os" ? value : null;
}
