"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { modeTarget, rememberMode, type ModeIndex } from "@/lib/mode";

export type ModeLinkProps = {
  /** Equivalencias web ↔ SO calculadas en el servidor (lib/mode-index.ts). */
  index: ModeIndex;
  locale: "es" | "en";
  className?: string;
  children: React.ReactNode;
  ariaLabel?: string;
  title?: string;
  onNavigate?: () => void;
};

/**
 * Enlace web → escritorio compartido: resuelve la misma página equivalente (o la raíz del SO) y guarda
 * la preferencia en la cookie, sea cual sea el enlace usado. Nunca redirige por su cuenta.
 */
export function ModeLink({ index, locale, className, children, ariaLabel, title, onNavigate }: ModeLinkProps) {
  const pathname = usePathname();
  const target = modeTarget(pathname, locale, index, "os");
  return (
    <Link className={className} href={target} prefetch={false} aria-label={ariaLabel} title={title} onClick={() => { rememberMode("os"); onNavigate?.(); }}>
      {children}
    </Link>
  );
}
