/**
 * Protector de pantalla de EDAV OS (docs/arquitectura-os.md, «Protector de pantalla»). Sin React ni DOM:
 * temporizador de inactividad con reloj y planificador inyectables, y física del logo «edav» rebotando.
 */
import { getLocalStorage, type StorageLike } from "./persistence";

// --- Preferencia -----------------------------------------------------------------------------------------
export const SCREENSAVER_MODES = ["bounce", "none"] as const;
export type ScreensaverMode = (typeof SCREENSAVER_MODES)[number];
export const SCREENSAVER_MINUTES = [1, 5, 10] as const;
export type ScreensaverMinutes = (typeof SCREENSAVER_MINUTES)[number];
export const DEFAULT_SCREENSAVER_MINUTES: ScreensaverMinutes = 5;

export function toScreensaverMinutes(value: unknown): ScreensaverMinutes {
  return SCREENSAVER_MINUTES.find((minutes) => minutes === value) ?? DEFAULT_SCREENSAVER_MINUTES;
}

// --- Inactividad -----------------------------------------------------------------------------------------
/** Eventos de usuario que reinician el contador (junto con `visibilitychange`, que se trata aparte). */
export const IDLE_EVENTS = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"] as const;

export type IdleTimerOptions = {
  timeoutMs: number;
  onIdle: () => void;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
};

export type IdleTimer = {
  /** Arranca el contador (también reinicia uno en marcha). */
  start(): void;
  /** Registra actividad: barato (solo anota la hora); el temporizador se reprograma al vencer. */
  activity(): void;
  /** Para el contador sin disparar. */
  stop(): void;
  /** `visibilitychange`: oculta = parar; visible = contar desde cero. */
  setHidden(hidden: boolean): void;
  readonly running: boolean;
};

/**
 * Un único temporizador de larga duración: al vencer comprueba cuánto falta desde la última actividad y,
 * si falta, se reprograma por el resto. Así `pointermove` no crea ni cancela temporizadores.
 */
export function createIdleTimer(options: IdleTimerOptions): IdleTimer {
  const now = options.now ?? Date.now;
  const setTimer = options.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = options.clearTimer ?? ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>));
  let handle: unknown = null;
  let last = 0;
  let hidden = false;

  const clear = () => { if (handle !== null) { clearTimer(handle); handle = null; } };
  const schedule = (ms: number) => { handle = setTimer(fire, ms); };
  function fire() {
    handle = null;
    const remaining = options.timeoutMs - (now() - last);
    if (remaining > 0) { schedule(remaining); return; }
    options.onIdle();
  }
  const timer: IdleTimer = {
    start() { clear(); last = now(); if (!hidden) schedule(options.timeoutMs); },
    activity() { last = now(); },
    stop() { clear(); },
    setHidden(value) {
      if (value === hidden) return;
      hidden = value;
      if (hidden) clear();
      else timer.start();
    },
    get running() { return handle !== null; },
  };
  return timer;
}

export type EligibilityInput = {
  mode: ScreensaverMode;
  hidden: boolean;
  /** Diálogo modal, arranque o inicio de sesión abiertos. */
  modalOpen: boolean;
  /** Foco en un campo de texto con contenido (un borrador). */
  typing: boolean;
  /** Pocket (≤ 768 px) o puntero táctil: no se activa solo (batería). */
  touch: boolean;
};

/** ¿Puede saltar solo el protector? (La vista previa y el comando ignoran todo salvo `hidden`.) */
export function canActivate(input: EligibilityInput): boolean {
  return input.mode !== "none" && !input.hidden && !input.modalOpen && !input.typing && !input.touch;
}

/** Campo editable con texto escrito: activar el protector podría tapar un borrador a medias. */
export function isTypingDraft(el: { tagName?: string; value?: unknown; isContentEditable?: boolean; type?: string } | null | undefined): boolean {
  if (!el) return false;
  const tag = (el.tagName ?? "").toUpperCase();
  if (tag === "TEXTAREA") return typeof el.value === "string" && el.value.length > 0;
  if (tag === "INPUT") {
    const nonText = ["button", "submit", "reset", "checkbox", "radio", "range", "color", "file", "image"];
    if (nonText.includes((el.type ?? "text").toLowerCase())) return false;
    return typeof el.value === "string" && el.value.length > 0;
  }
  return el.isContentEditable === true;
}

// --- Física ----------------------------------------------------------------------------------------------
/** Colores como tokens de `app/styles/tokens.css` (se usan con `var(...)`); ninguno es hex. */
export const PALETTE = [
  "--c-ico-red", "--c-ico-yellow", "--c-ico-green", "--c-ico-blue-light", "--c-luna-hover-edge",
] as const;

export const SPEED = 140; // px/s por eje: calmado
export const CORNER_TOLERANCE = 6; // px
export const MAX_DT = 0.05; // s; una pestaña dormida no teletransporta el logo

export type Bounds = { width: number; height: number; boxW: number; boxH: number };
export type BounceState = { x: number; y: number; vx: number; vy: number; color: number; corners: number };
export type StepResult = { state: BounceState; hitX: boolean; hitY: boolean; corner: boolean };

export function nextColor(index: number): number {
  return (index + 1) % PALETTE.length;
}

const range = (bounds: Bounds) => ({ maxX: Math.max(0, bounds.width - bounds.boxW), maxY: Math.max(0, bounds.height - bounds.boxH) });

/** Estado inicial determinista con `random()` inyectable (por defecto `Math.random`). */
export function initialState(bounds: Bounds, random: () => number = Math.random, corners = 0): BounceState {
  const { maxX, maxY } = range(bounds);
  return {
    x: random() * maxX, y: random() * maxY,
    vx: random() < 0.5 ? -SPEED : SPEED, vy: random() < 0.5 ? -SPEED : SPEED,
    color: Math.floor(random() * PALETTE.length) % PALETTE.length, corners,
  };
}

/** Un eje: avanza y rebota (reflejando el exceso). Devuelve posición, velocidad y si tocó borde. */
function axis(pos: number, vel: number, dt: number, max: number): { pos: number; vel: number; hit: boolean } {
  let p = pos + vel * dt;
  let v = vel;
  let hit = false;
  if (max <= 0) return { pos: 0, vel: v, hit: false };
  if (p <= 0) { p = Math.min(-p, max); v = Math.abs(v); hit = true; }
  else if (p >= max) { p = Math.max(2 * max - p, 0); v = -Math.abs(v); hit = true; }
  return { pos: p, vel: v, hit };
}

/**
 * Avanza `dt` segundos. Pura: no muta `state`. Cada rebote cambia de color; si en un rebote el otro eje está a
 * `CORNER_TOLERANCE` px o menos de su borde (o rebotan los dos a la vez) cuenta una esquina.
 */
export function step(state: BounceState, dt: number, bounds: Bounds): StepResult {
  const d = Math.min(Math.max(dt, 0), MAX_DT);
  const { maxX, maxY } = range(bounds);
  const ax = axis(state.x, state.vx, d, maxX);
  const ay = axis(state.y, state.vy, d, maxY);
  const nearX = ax.pos <= CORNER_TOLERANCE || maxX - ax.pos <= CORNER_TOLERANCE;
  const nearY = ay.pos <= CORNER_TOLERANCE || maxY - ay.pos <= CORNER_TOLERANCE;
  const corner = (ax.hit && ay.hit) || (ax.hit && nearY) || (ay.hit && nearX);
  const bounced = ax.hit || ay.hit;
  return {
    state: {
      x: ax.pos, y: ay.pos, vx: ax.vel, vy: ay.vel,
      color: bounced ? nextColor(state.color) : state.color,
      corners: state.corners + (corner ? 1 : 0),
    },
    hitX: ax.hit, hitY: ay.hit, corner,
  };
}

/** Si el tamaño de la pantalla o del logo cambia, devuelve el estado con el logo dentro de los límites. */
export function clampState(state: BounceState, bounds: Bounds): BounceState {
  const { maxX, maxY } = range(bounds);
  const x = Math.min(Math.max(state.x, 0), maxX);
  const y = Math.min(Math.max(state.y, 0), maxY);
  return x === state.x && y === state.y ? state : { ...state, x, y };
}

// --- Contador de esquinas (en el dispositivo) --------------------------------------------------------------
export const CORNERS_KEY = "edav-os:screensaver-corners:v1";
export const MAX_CORNERS = 999_999;

export function parseCorners(raw: string | null | undefined): number {
  if (typeof raw !== "string" || raw.length > 12) return 0;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? Math.min(n, MAX_CORNERS) : 0;
}

export function loadCorners(storage: StorageLike | null = getLocalStorage()): number {
  try { return parseCorners(storage?.getItem(CORNERS_KEY)); } catch { return 0; }
}

export function saveCorners(count: number, storage: StorageLike | null = getLocalStorage()): void {
  try { storage?.setItem(CORNERS_KEY, String(Math.min(Math.max(Math.trunc(count), 0), MAX_CORNERS))); } catch { /* bloqueado: se queda en memoria */ }
}

// --- Modo de movimiento reducido ------------------------------------------------------------------------------
/** Con `prefers-reduced-motion` el logo no rebota: queda quieto y cambia de color despacio. */
export const CALM_COLOR_MS = 6000;
