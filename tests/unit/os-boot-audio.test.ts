import { afterEach, describe, expect, it, vi } from "vitest";
import { createAudio } from "@/components/os/audio";

/** AudioContext simulado: cuenta contextos y osciladores creados. */
function installFakes({ deferResume = false } = {}) {
  const target = new EventTarget();
  const stats = { contexts: 0, oscillators: 0 };
  const pendingResumes: Array<() => void> = [];
  let stoppedImmediately = 0;
  class FakeContext {
    state = deferResume ? "suspended" : "running";
    currentTime = 0;
    destination = {};
    constructor() { stats.contexts++; }
    createOscillator() {
      stats.oscillators++;
      return Object.assign(new EventTarget(), {
        type: "",
        frequency: { setValueAtTime() {} },
        connect() {},
        start() {},
        stop(at?: number) { if (at === undefined) stoppedImmediately++; },
      });
    }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    resume() {
      if (deferResume) return new Promise<void>((resolve) => {
        pendingResumes.push(() => { this.state = "running"; resolve(); });
      });
      this.state = "running";
      return Promise.resolve();
    }
    suspend() { this.state = "suspended"; return Promise.resolve(); }
    close() { this.state = "closed"; return Promise.resolve(); }
  }
  vi.stubGlobal("window", target);
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("navigator", {});
  return {
    target, stats,
    get stoppedImmediately() { return stoppedImmediately; },
    resolveResumes() { for (const resume of pendingResumes.splice(0)) resume(); },
  };
}

function pointerEvent(type: "pointerdown" | "pointerup", pointerType: string) {
  return Object.assign(new Event(type), { pointerType });
}

afterEach(() => vi.unstubAllGlobals());

describe("audio opcional", () => {
  it("apagado por defecto: no crea contexto ni suena", () => {
    const { stats } = installFakes();
    const audio = createAudio();
    audio.play("open");
    expect(stats).toEqual({ contexts: 0, oscillators: 0 });
  });
  it("activado pero sin gesto del usuario: no suena ni crea contexto", () => {
    const { stats } = installFakes();
    const audio = createAudio();
    audio.setEnabled(true);
    audio.play("boot");
    expect(stats).toEqual({ contexts: 0, oscillators: 0 });
  });
  it("tras un gesto suena; al apagarlo vuelve a callar", () => {
    const { target, stats } = installFakes();
    const audio = createAudio();
    audio.setEnabled(true);
    target.dispatchEvent(pointerEvent("pointerdown", "mouse"));
    expect(stats.contexts).toBe(1);
    audio.play("open");
    expect(stats.oscillators).toBe(1);
    audio.play("error");
    expect(stats.oscillators).toBe(3);
    audio.setEnabled(false);
    audio.play("open");
    expect(stats.oscillators).toBe(3);
    audio.dispose();
  });
  it.each(["touch", "pen"])("espera a soltar el puntero %s antes de reproducir audio", (pointerType) => {
    const { target, stats } = installFakes();
    const audio = createAudio();
    audio.setEnabled(true);
    target.dispatchEvent(pointerEvent("pointerdown", pointerType));
    audio.play("boot");
    expect(stats).toEqual({ contexts: 0, oscillators: 0 });
    target.dispatchEvent(pointerEvent("pointerup", pointerType));
    audio.play("boot");
    expect(stats).toEqual({ contexts: 1, oscillators: 3 });
    audio.dispose();
  });
  it("espera una activación del navegador y acepta el teclado", () => {
    const { target, stats } = installFakes();
    const userActivation = { isActive: false, hasBeenActive: false };
    vi.stubGlobal("navigator", { userActivation });
    const audio = createAudio();
    audio.setEnabled(true);
    target.dispatchEvent(new Event("keydown"));
    expect(stats.contexts).toBe(0);
    userActivation.hasBeenActive = true;
    target.dispatchEvent(new Event("keydown"));
    audio.play("open");
    expect(stats).toEqual({ contexts: 1, oscillators: 1 });
    audio.dispose();
  });
  it("sin Web Audio no lanza", () => {
    installFakes();
    vi.stubGlobal("AudioContext", undefined);
    const audio = createAudio();
    audio.setEnabled(true);
    expect(() => audio.play("open")).not.toThrow();
  });

  it("silenciar corta el tono activo y evita reanudarlo tras activar el sonido", () => {
    const fake = installFakes();
    const audio = createAudio();
    audio.setEnabled(true);
    fake.target.dispatchEvent(pointerEvent("pointerdown", "mouse"));
    audio.play("boot");
    audio.setEnabled(false);
    audio.setEnabled(true);
    expect(fake.stoppedImmediately).toBe(3);
    expect(fake.stats.oscillators).toBe(3);
  });

  it("descarta el tono pendiente si se silencia antes de que el navegador reanude el audio", async () => {
    const fake = installFakes({ deferResume: true });
    const audio = createAudio();
    audio.setEnabled(true);
    fake.target.dispatchEvent(pointerEvent("pointerdown", "mouse"));
    audio.play("boot");
    audio.setEnabled(false);
    audio.setEnabled(true);
    fake.resolveResumes();
    await Promise.resolve();
    expect(fake.stats.oscillators).toBe(0);
    audio.play("open");
    expect(fake.stats.oscillators).toBe(1);
  });
});
