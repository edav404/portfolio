"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { IDLE_EVENTS, canActivate, createIdleTimer, isTypingDraft } from "@/lib/os/screensaver";
import type { Prefs } from "@/lib/os/prefs";
import type { OsCopy } from "./types";
import { usePocket } from "./use-pocket";

/** Capa diferida: el protector no suma nada a la carga del SO hasta que salta (o se pide una vista previa). */
const loadScreensaver = () => import("./screensaver");
const Screensaver = dynamic(loadScreensaver, { ssr: false });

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
    let pending = false; // activación pendiente mientras carga el módulo diferido: cancelable
    const eligible = () => canActivate({
      mode,
      hidden: document.hidden,
      modalOpen: document.querySelector('[aria-modal="true"]') !== null,
      typing: isTypingDraft(document.activeElement as HTMLInputElement | null),
      touch: window.matchMedia("(pointer: coarse)").matches,
    });
    const timer = createIdleTimer({
      timeoutMs: minutes * 60_000,
      onIdle() {
        if (!eligible()) { timer.start(); return; }
        pending = true;
        void loadScreensaver().then(() => {
          if (!pending) return; // hubo actividad o la pestaña se ocultó mientras cargaba
          pending = false;
          if (eligible()) setActive(true);
          else timer.start();
        });
      },
    });
    const cancelPending = () => { if (pending) { pending = false; timer.start(); } };
    const onActivity = () => { timer.activity(); cancelPending(); };
    const onVisibility = () => { timer.setHidden(document.hidden); if (document.hidden) pending = false; };
    for (const type of IDLE_EVENTS) window.addEventListener(type, onActivity, { capture: true, passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    timer.start();
    // Precarga del módulo cuando falta poco (80 %), para que la activación sea inmediata.
    const preload = window.setTimeout(() => { void loadScreensaver(); }, minutes * 60_000 * 0.8);
    return () => {
      pending = false;
      window.clearTimeout(preload);
      timer.stop();
      for (const type of IDLE_EVENTS) window.removeEventListener(type, onActivity, true);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, mode, minutes]);

  return active ? <Screensaver copy={copy} onClose={close}/> : null;
}
