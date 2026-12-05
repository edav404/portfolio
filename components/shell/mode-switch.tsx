"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { modeTarget, readMode, rememberMode, type ModeIndex } from "@/lib/mode";
import styles from "./mode-switch.module.css";

export type ModeSwitchProps = {
  /** Equivalencias web ↔ SO calculadas en el servidor (lib/mode-index.ts). */
  index: ModeIndex;
  locale: "es" | "en";
  /** Ruta de la portada: solo ahí se muestra el aviso de «continuar en el escritorio». */
  homeHref: string;
  /** «Modo escritorio». */
  label: string;
  /** Nombre accesible del enlace (más descriptivo que el texto visible). */
  ariaLabel: string;
  /** «Continuar en el escritorio →»: texto del aviso (punto visual + texto para lectores). */
  continueLabel: string;
  onNavigate?: () => void;
};

// La cookie solo existe en el cliente: el HTML del servidor nunca lleva el aviso, así que no hay desajuste
// de hidratación ni cambio de maquetación (el punto está superpuesto, fuera del flujo).
const noop = () => () => {};
const preference = () => readMode(document.cookie);
const serverPreference = () => null;

/**
 * Enlace «Modo escritorio» de la cabecera web: lleva a la misma página en EDAV OS (o a su raíz) y
 * recuerda la preferencia en una cookie. Es un enlace, no un botón; nunca redirige por su cuenta.
 */
export function ModeSwitch({ index, locale, homeHref, label, ariaLabel, continueLabel, onNavigate }: ModeSwitchProps) {
  const pathname = usePathname();
  const saved = useSyncExternalStore(noop, preference, serverPreference);
  const target = modeTarget(pathname, locale, index, "os");
  const hint = saved === "os" && pathname === homeHref;
  return (
    <span className={styles.slot}>
    <Link className={styles.link} href={target} prefetch={false} aria-label={hint ? `${ariaLabel}. ${continueLabel}` : ariaLabel} title={hint ? continueLabel : undefined} onClick={() => { rememberMode("os"); onNavigate?.(); }}>
      <svg className={styles.glyph} viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
        <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4"/>
        <path d="M1.5 6h13" stroke="currentColor" strokeWidth="1.4"/>
        <circle cx="4" cy="4.25" r=".8" fill="currentColor"/>
        <circle cx="6.4" cy="4.25" r=".8" fill="currentColor"/>
      </svg>
      <span className={styles.text}>{label}</span>
      {hint ? <span className={styles.dot} aria-hidden="true"/> : null}
    </Link>
    </span>
  );
}
