/**
 * Índice de equivalencias web ↔ SO para un idioma, desde el catálogo (`osProjectSlugs`).
 * Solo servidor (importa el catálogo): lo calculan SiteShell y OsLayoutView y llega por props.
 */
import { osProjectSlugs } from "@/content/projects";
import type { Locale } from "@/content/types";
import { buildModeIndex, type ModeIndex } from "./mode";

export function modeIndex(locale: Locale): ModeIndex {
  return buildModeIndex(locale, osProjectSlugs);
}
