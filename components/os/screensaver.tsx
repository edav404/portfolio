"use client";

import { useEffect, useRef, useState } from "react";
import { format } from "@/content/format";
import {
  CALM_COLOR_MS, PALETTE, clampState, initialState, loadCorners, nextColor, saveCorners, step,
  type Bounds,
} from "@/lib/os/screensaver";
import type { OsCopy } from "./types";

type Props = { copy: OsCopy["screensaver"]; onClose(): void };

const GRACE_MS = 300; // el gesto que lo lanzó (clic, Intro) no debe cerrarlo al instante
const MOVE_PX = 6;
const GLOW_MS = 1400;
const SWALLOW_MS = 500;

const swallow = (event: Event) => { event.stopPropagation(); event.preventDefault(); };
let releaseTimer = 0;
function stopSwallowing() {
  window.clearTimeout(releaseTimer);
  for (const type of ["click", "keyup"]) window.removeEventListener(type, swallow, true);
}
/** Solo tras un cierre real por gesto: absorbe el clic/keyup de ese gesto (sobrevive al desmontaje de la capa) y caduca a los 500 ms. */
function swallowNextRelease() {
  stopSwallowing();
  for (const type of ["click", "keyup"]) window.addEventListener(type, swallow, true);
  releaseTimer = window.setTimeout(stopSwallowing, SWALLOW_MS);
}

/**
 * Protector de pantalla «edav rebotando» (lógica en `lib/os/screensaver`). Capa decorativa `aria-hidden`
 * dentro de `.os-root`: nunca recibe el foco, cualquier tecla, clic o movimiento la cierra (la tecla o el
 * clic que la cierran no llegan a la app de debajo) y el foco se devuelve donde estaba. Una sola animación
 * por `requestAnimationFrame` que escribe `transform`; sin renders de React por fotograma.
 * Con `prefers-reduced-motion`: el logo queda quieto en el centro y cambia de color despacio.
 */
export default function Screensaver({ copy, onClose }: Props) {
  const layerRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  // Solo se monta en el cliente (carga diferida sin SSR): leer el medio en el inicializador es seguro.
  const [calm] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [corners, setCorners] = useState(() => loadCorners());
  const cornersRef = useRef(corners);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  // Si la capa se desmonta sin gesto (p. ej. navegación), no debe quedar ningún bloqueo activo.

  useEffect(() => {
    const layer = layerRef.current;
    const logo = logoRef.current;
    if (!layer || !logo) return;
    const restoreTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const armedAt = performance.now();
    let closed = false;
    let frame = 0;
    let glowTimer = 0;
    let calmTimer = 0;
    let origin: { x: number; y: number } | null = null;

    const paint = (color: number) => { logo.style.color = `var(${PALETTE[color]})`; };

    // Movimiento reducido: logo quieto y fundido lento entre colores.
    if (reduced) {
      let color = 0;
      paint(color);
      logo.dataset.ready = "";
      calmTimer = window.setInterval(() => { color = nextColor(color); paint(color); }, CALM_COLOR_MS);
    }

    const measure = (): Bounds => ({ width: layer.clientWidth, height: layer.clientHeight, boxW: logo.offsetWidth, boxH: logo.offsetHeight });
    let state = initialState(measure(), Math.random, cornersRef.current);
    if (!reduced) {
      paint(state.color);
      logo.style.transform = `translate3d(${state.x}px,${state.y}px,0)`;
      logo.dataset.ready = "";
      let last = performance.now();
      const tick = (time: number) => {
        const result = step(state, (time - last) / 1000, measure());
        last = time;
        state = result.state;
        logo.style.transform = `translate3d(${state.x}px,${state.y}px,0)`;
        if (result.hitX || result.hitY) paint(state.color);
        if (result.corner) {
          cornersRef.current = state.corners;
          saveCorners(state.corners);
          setCorners(state.corners);
          logo.removeAttribute("data-glow");
          void logo.offsetWidth; // reinicia la animación del destello
          logo.dataset.glow = "";
          window.clearTimeout(glowTimer);
          glowTimer = window.setTimeout(() => logo.removeAttribute("data-glow"), GLOW_MS);
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    const onResize = () => { if (!reduced) state = clampState(state, measure()); };
    window.addEventListener("resize", onResize);

    const GESTURES = ["pointerdown", "mousedown", "keydown", "wheel", "touchstart", "pointermove"];
    // Cierre por gesto real: el clic/tecla que lo cierran no deben activar nada debajo.
    const close = () => {
      if (closed) return;
      closed = true;
      swallowNextRelease();
      // El foco vuelve exactamente donde estaba (un clic sobre la capa podría haberlo soltado).
      if (restoreTo?.isConnected && document.activeElement !== restoreTo) restoreTo.focus({ preventScroll: true });
      closeRef.current();
    };
    function onEvent(event: Event) {
      if (performance.now() - armedAt < GRACE_MS) { if (event.type !== "pointermove") swallow(event); return; }
      if (event.type === "pointermove") {
        const { clientX, clientY } = event as PointerEvent;
        if (origin === null) { origin = { x: clientX, y: clientY }; return; }
        if (Math.hypot(clientX - origin.x, clientY - origin.y) < MOVE_PX) return;
      } else {
        swallow(event);
      }
      close();
    }
    for (const type of GESTURES) window.addEventListener(type, onEvent, { capture: true, passive: false });
    // Limpieza de recursos (también en el desmontaje doble de Strict Mode): no cierra ni instala bloqueos.
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(glowTimer);
      window.clearInterval(calmTimer);
      window.removeEventListener("resize", onResize);
      for (const type of GESTURES) window.removeEventListener(type, onEvent, true);
    };
  }, []);

  return (
    <div ref={layerRef} className="os-screensaver" aria-hidden="true" data-calm={calm ? "" : undefined}>
      <div ref={logoRef} className="os-screensaver__logo"><span>{copy.logo}</span></div>
      {calm ? null : <p className="os-screensaver__count">{format(copy.corners, { count: corners })}</p>}
    </div>
  );
}
