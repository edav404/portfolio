import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CORNERS_KEY, CORNER_TOLERANCE, IDLE_EVENTS, MAX_DT, PALETTE, SPEED, canActivate, clampState, createIdleTimer,
  initialState, isTypingDraft, loadCorners, nextColor, parseCorners, saveCorners, step, toScreensaverMinutes,
  type BounceState, type Bounds,
} from "@/lib/os/screensaver";
import type { StorageLike } from "@/lib/os/persistence";

/** Reloj y planificador falsos: `advance(ms)` dispara lo que venza. */
function fakeClock() {
  let time = 0;
  let next = 1;
  const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    now: () => time,
    setTimer: (fn: () => void, ms: number) => { const id = next++; timers.set(id, { at: time + ms, fn }); return id; },
    clearTimer: (id: unknown) => { timers.delete(id as number); },
    pending: () => timers.size,
    advance(ms: number) {
      const end = time + ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        time = due[1].at;
        due[1].fn();
      }
      time = end;
    },
  };
}

describe("temporizador de inactividad", () => {
  it("dispara tras el tiempo sin actividad", () => {
    const clock = fakeClock();
    let fired = 0;
    const timer = createIdleTimer({ timeoutMs: 1000, onIdle: () => fired++, ...clock });
    timer.start();
    clock.advance(999);
    expect(fired).toBe(0);
    clock.advance(1);
    expect(fired).toBe(1);
  });

  it("la actividad lo retrasa sin crear temporizadores nuevos", () => {
    const clock = fakeClock();
    let fired = 0;
    const timer = createIdleTimer({ timeoutMs: 1000, onIdle: () => fired++, ...clock });
    timer.start();
    clock.advance(600);
    timer.activity();
    expect(clock.pending()).toBe(1);
    clock.advance(600);
    expect(fired).toBe(0); // venció el primero a los 1000, faltaban 600 y se reprogramó
    clock.advance(400);
    expect(fired).toBe(1);
  });

  it("stop cancela y start reinicia desde cero", () => {
    const clock = fakeClock();
    let fired = 0;
    const timer = createIdleTimer({ timeoutMs: 1000, onIdle: () => fired++, ...clock });
    timer.start();
    timer.stop();
    clock.advance(5000);
    expect(fired).toBe(0);
    expect(timer.running).toBe(false);
    timer.start();
    clock.advance(1000);
    expect(fired).toBe(1);
  });

  it("pestaña oculta: para; al volver cuenta desde cero", () => {
    const clock = fakeClock();
    let fired = 0;
    const timer = createIdleTimer({ timeoutMs: 1000, onIdle: () => fired++, ...clock });
    timer.start();
    clock.advance(900);
    timer.setHidden(true);
    clock.advance(5000);
    expect(fired).toBe(0);
    timer.setHidden(false);
    clock.advance(999);
    expect(fired).toBe(0);
    clock.advance(1);
    expect(fired).toBe(1);
  });

  it("los eventos que reinician son los pedidos", () => {
    expect([...IDLE_EVENTS].sort()).toEqual(["keydown", "pointerdown", "pointermove", "touchstart", "wheel"]);
  });
});

describe("elegibilidad", () => {
  const ok = { mode: "bounce", hidden: false, modalOpen: false, typing: false, touch: false } as const;
  it("salta solo en el caso limpio", () => {
    expect(canActivate(ok)).toBe(true);
    expect(canActivate({ ...ok, mode: "none" })).toBe(false);
    expect(canActivate({ ...ok, hidden: true })).toBe(false);
    expect(canActivate({ ...ok, modalOpen: true })).toBe(false);
    expect(canActivate({ ...ok, typing: true })).toBe(false);
    expect(canActivate({ ...ok, touch: true })).toBe(false);
  });
  it("solo cuenta como borrador un campo de texto con contenido", () => {
    expect(isTypingDraft(null)).toBe(false);
    expect(isTypingDraft({ tagName: "TEXTAREA", value: "hola" })).toBe(true);
    expect(isTypingDraft({ tagName: "TEXTAREA", value: "" })).toBe(false);
    expect(isTypingDraft({ tagName: "INPUT", type: "text", value: "x" })).toBe(true);
    expect(isTypingDraft({ tagName: "INPUT", type: "checkbox", value: "on" })).toBe(false);
    expect(isTypingDraft({ tagName: "DIV", isContentEditable: true })).toBe(true);
    expect(isTypingDraft({ tagName: "BUTTON" })).toBe(false);
  });
});

const bounds: Bounds = { width: 1000, height: 600, boxW: 100, boxH: 50 }; // x en 0…900, y en 0…550
const at = (patch: Partial<BounceState>): BounceState => ({ x: 400, y: 300, vx: SPEED, vy: SPEED, color: 0, corners: 0, ...patch });

describe("física del rebote", () => {
  it("avanza en línea recta sin tocar bordes y no muta la entrada", () => {
    const before = Object.freeze(at({}));
    const r = step(before, 0.05, bounds);
    expect(r.state.x).toBeCloseTo(400 + SPEED * 0.05);
    expect(r.state.y).toBeCloseTo(300 + SPEED * 0.05);
    expect(r.hitX || r.hitY || r.corner).toBe(false);
    expect(r.state.color).toBe(0);
  });

  it("rebota en cada borde, refleja la velocidad y cambia de color", () => {
    const right = step(at({ x: 899 }), 0.05, bounds);
    expect(right.hitX).toBe(true);
    expect(right.state.vx).toBe(-SPEED);
    expect(right.state.x).toBeLessThanOrEqual(900);
    expect(right.state.color).toBe(1);
    const left = step(at({ x: 1, vx: -SPEED }), 0.05, bounds);
    expect(left.state.vx).toBe(SPEED);
    expect(left.state.x).toBeGreaterThanOrEqual(0);
    const bottom = step(at({ y: 549 }), 0.05, bounds);
    expect(bottom.hitY && bottom.state.vy === -SPEED).toBe(true);
    const top = step(at({ y: 1, vy: -SPEED }), 0.05, bounds);
    expect(top.state.vy).toBe(SPEED);
  });

  it("dt grande se acota (MAX_DT) y el logo nunca sale", () => {
    const r = step(at({ x: 10 }), 60, bounds);
    expect(r.state.x).toBeCloseTo(10 + SPEED * MAX_DT);
    let s = at({});
    for (let i = 0; i < 5000; i++) {
      s = step(s, 1 / 60, bounds).state;
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(900);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(550);
    }
  });

  it("esquina: los dos ejes rebotan a la vez", () => {
    const r = step(at({ x: 899, y: 549 }), 0.05, bounds);
    expect(r.corner).toBe(true);
    expect(r.state.corners).toBe(1);
  });

  it("esquina con tolerancia: rebota un eje con el otro a pocos px del borde", () => {
    const near = step(at({ x: 899, y: 550 - CORNER_TOLERANCE + 1 - SPEED * 0.05, vy: SPEED }), 0.05, bounds);
    expect(near.hitX).toBe(true);
    expect(near.corner).toBe(true);
    const far = step(at({ x: 899, y: 300 }), 0.05, bounds);
    expect(far.hitX).toBe(true);
    expect(far.corner).toBe(false);
    expect(far.state.corners).toBe(0);
  });

  it("el ciclo de colores da la vuelta por la paleta", () => {
    let c = 0;
    const seen = new Set<number>();
    for (let i = 0; i < PALETTE.length; i++) { seen.add(c); c = nextColor(c); }
    expect(seen.size).toBe(PALETTE.length);
    expect(c).toBe(0);
  });

  it("la paleta usa solo tokens que existen en tokens.css", () => {
    const css = readFileSync("app/styles/tokens.css", "utf8");
    for (const token of PALETTE) expect(css).toMatch(new RegExp(`${token}\\s*:`));
  });

  it("initialState queda dentro y es determinista con random inyectado", () => {
    const s = initialState(bounds, () => 0.5);
    expect(s).toMatchObject({ x: 450, y: 275 });
    expect(Math.abs(s.vx)).toBe(SPEED);
    expect(initialState(bounds, () => 0.999).color).toBeLessThan(PALETTE.length);
  });

  it("clampState reencuadra tras un cambio de tamaño y conserva la referencia si no hace falta", () => {
    const s = at({ x: 900, y: 550 });
    expect(clampState(s, bounds)).toBe(s);
    expect(clampState(s, { ...bounds, width: 500, height: 300 })).toMatchObject({ x: 400, y: 250 });
  });

  it("si el logo no cabe, no se mueve ni da error", () => {
    const r = step(at({}), 0.05, { width: 50, height: 50, boxW: 100, boxH: 100 });
    expect(r.state.x).toBe(0);
    expect(r.state.y).toBe(0);
  });
});

describe("contador de esquinas", () => {
  const memory = (initial?: string): StorageLike & { data: Map<string, string> } => {
    const data = new Map<string, string>(initial === undefined ? [] : [[CORNERS_KEY, initial]]);
    return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
  };
  it("ida y vuelta y tolera basura o almacenamiento roto", () => {
    const store = memory();
    saveCorners(7, store);
    expect(loadCorners(store)).toBe(7);
    for (const raw of ["", "-3", "1.5", "abc", "99999999999999"]) expect(parseCorners(raw)).toBe(0);
    expect(parseCorners(null)).toBe(0);
    const broken: StorageLike = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); }, removeItem: () => undefined };
    expect(loadCorners(broken)).toBe(0);
    expect(() => saveCorners(1, broken)).not.toThrow();
    expect(loadCorners(null)).toBe(0);
  });
});

describe("minutos", () => {
  it("solo 1, 5 o 10; el resto vuelve a 5", () => {
    expect([1, 5, 10].map(toScreensaverMinutes)).toEqual([1, 5, 10]);
    expect([0, 3, "5", null, undefined].map(toScreensaverMinutes)).toEqual([5, 5, 5, 5, 5]);
  });
});
