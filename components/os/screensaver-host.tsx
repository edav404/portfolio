"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { IDLE_EVENTS, canActivate, createIdleTimer, isTypingDraft } from "@/lib/os/screensaver";
import type { Prefs } from "@/lib/os/prefs";
import type { OsCopy } from "./types";
import { usePocket } from "./use-pocket";

/** Capa diferida: el protector no suma nada a la carga del SO hasta que salta (o se pide una vista previa). */
const Screensaver = dynamic(() => import("./screensaver"), { ssr: false });

type Props = {
  prefs: Prefs;
  copy: OsCopy["screensaver"];
  /** Arranque o inicio de sesión visibles. */
  blocked: boolean;
  /** Contador de peticiones explícitas (Vista previa, comando de terminal): salta aunque no haya inactividad. */
  request: number;
};

/**
 * Vigila la inactividad del escritorio (solo con el protector activado y fuera de Pocket/táctil) y monta
 * la capa diferida. Si al vencer hay un modal, un borrador en un campo o la pestaña está oculta, no salta
 * y vuelve a contar. Sin protector (opción «Ninguno») no registra ningún listener.
 */
export function ScreensaverHost({ prefs, copy, blocked, request }: Props) {
  const pocket = usePocket();
  const [active, setActive] = useState(false);
  const [seen, setSeen] = useState(request);
  if (request !== seen) { setSeen(request); if (!document.hidden) setActive(true); }
  const close = useCallback(() => setActive(false), []);

  const enabled = prefs.screensaver !== "none" && !pocket && !blocked && !active;
  const { screensaver: mode, screensaverMinutes: minutes } = prefs;
  useEffect(() => {
    if (!enabled) return;
    const timer = createIdleTimer({
      timeoutMs: minutes * 60_000,
      onIdle() {
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        const modalOpen = document.querySelector('[aria-modal="true"]') !== null;
        if (canActivate({ mode, hidden: document.hidden, modalOpen, typing: isTypingDraft(document.activeElement as HTMLInputElement | null), touch: coarse })) setActive(true);
        else timer.start();
      },
    });
    const onActivity = () => timer.activity();
    const onVisibility = () => timer.setHidden(document.hidden);
    for (const type of IDLE_EVENTS) window.addEventListener(type, onActivity, { capture: true, passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    timer.start();
    return () => {
      timer.stop();
      for (const type of IDLE_EVENTS) window.removeEventListener(type, onActivity, true);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, mode, minutes]);

  return active ? <Screensaver copy={copy} onClose={close}/> : null;
}
