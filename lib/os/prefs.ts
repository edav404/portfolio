/**
 * Preferencias del SO (docs/arquitectura-os.md §2.1). Sin React ni DOM.
 * Atajos y voz opt-in. Las elecciones existentes sobreviven a los cambios de defaults.
 *
 * Compatible con `useSyncExternalStore`: `getSnapshot` y `getServerSnapshot` devuelven siempre el
 * mismo tipo y referencias estables (el objeto de defaults congelado hasta que algo cambia de verdad).
 */
import { getLocalStorage, type StorageLike } from "./persistence";
import { DEFAULT_SCREENSAVER_MINUTES, SCREENSAVER_MODES, toScreensaverMinutes, type ScreensaverMinutes, type ScreensaverMode } from "./screensaver";

export const AGENTS = {
  clippy: "Clippy", bonzi: "Bonzi", f1: "F1", genie: "Genie", genius: "Genius",
  links: "Links", merlin: "Merlin", peedy: "Peedy", rocky: "Rocky", rover: "Rover",
} as const;
export type AgentId = keyof typeof AGENTS;
export const CRT_LEVELS = ["soft", "medium", "strong"] as const;
export type CrtLevel = (typeof CRT_LEVELS)[number];
/** Esquina de la zona útil donde se ancla la mascota (alternativa sin arrastre, WCAG 2.5.7). */
export type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";
export const CORNERS: readonly Corner[] = ["top-left", "top-right", "bottom-left", "bottom-right"];
export const DEFAULT_CORNER: Corner = "bottom-right";
export type Prefs = {
  readonly sound: boolean;
  readonly screenEffect: boolean;
  readonly crtLevel: CrtLevel;
  readonly assistant: AgentId | "none";
  readonly lastAgent: AgentId;
  readonly assistantCorner: Corner;
  readonly voice: boolean;
  readonly displayName: string;
  readonly onboardingSeen: boolean;
  readonly shortcuts: boolean;
  /** Protector de pantalla («edav rebotando» o ninguno) y minutos de inactividad (1, 5 o 10). */
  readonly screensaver: ScreensaverMode;
  readonly screensaverMinutes: ScreensaverMinutes;
};

export const PREFS_KEY = "edav-os:prefs:v1";
export const PREFS_VERSION = 1;
export const DEFAULT_PREFS: Prefs = Object.freeze({
  sound: true, screenEffect: true, crtLevel: "soft", assistant: "clippy", lastAgent: "clippy",
  assistantCorner: DEFAULT_CORNER, voice: false, displayName: "", onboardingSeen: false, shortcuts: false,
  screensaver: "bounce", screensaverMinutes: DEFAULT_SCREENSAVER_MINUTES,
});

export function samePrefs(a: Prefs, b: Prefs): boolean {
  return a.sound === b.sound && a.screenEffect === b.screenEffect && a.crtLevel === b.crtLevel
    && a.assistant === b.assistant && a.lastAgent === b.lastAgent && a.assistantCorner === b.assistantCorner
    && a.voice === b.voice && a.displayName === b.displayName && a.onboardingSeen === b.onboardingSeen && a.shortcuts === b.shortcuts
    && a.screensaver === b.screensaver && a.screensaverMinutes === b.screensaverMinutes;
}

function isAgent(value: unknown): value is AgentId {
  return typeof value === "string" && Object.hasOwn(AGENTS, value);
}

export function normalizeName(value: string): string {
  return [...value.trim()].filter((char) => char >= " " && char !== "\u007f").slice(0, 32).join("");
}

/** Normaliza un objeto cualquiera a `Prefs` válidas; devuelve `DEFAULT_PREFS` (misma referencia) si coincide. */
export function normalizePrefs(value: unknown): Prefs {
  if (typeof value !== "object" || value === null) return DEFAULT_PREFS;
  const v = value as Record<string, unknown>;
  const next: Prefs = {
    sound: typeof v.sound === "boolean" ? v.sound : DEFAULT_PREFS.sound,
    screenEffect: typeof v.screenEffect === "boolean" ? v.screenEffect : DEFAULT_PREFS.screenEffect,
    crtLevel: CRT_LEVELS.find((level) => level === v.crtLevel) ?? DEFAULT_PREFS.crtLevel,
    assistant: v.assistant === "none" || isAgent(v.assistant) ? v.assistant : DEFAULT_PREFS.assistant,
    lastAgent: isAgent(v.assistant) ? v.assistant : isAgent(v.lastAgent) ? v.lastAgent : DEFAULT_PREFS.lastAgent,
    assistantCorner: CORNERS.find((corner) => corner === v.assistantCorner) ?? DEFAULT_CORNER,
    voice: v.voice === true,
    displayName: typeof v.displayName === "string" ? normalizeName(v.displayName) : "",
    onboardingSeen: v.onboardingSeen === true,
    shortcuts: v.shortcuts === true,
    screensaver: SCREENSAVER_MODES.find((mode) => mode === v.screensaver) ?? DEFAULT_PREFS.screensaver,
    screensaverMinutes: toScreensaverMinutes(v.screensaverMinutes),
  };
  return samePrefs(next, DEFAULT_PREFS) ? DEFAULT_PREFS : Object.freeze(next);
}

export function parsePrefs(raw: string | null | undefined): Prefs {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 2048) return DEFAULT_PREFS;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null || (data as { v?: unknown }).v !== PREFS_VERSION) return DEFAULT_PREFS;
    return normalizePrefs((data as { prefs?: unknown }).prefs);
  } catch {
    return DEFAULT_PREFS;
  }
}

export function serializePrefs(prefs: Prefs): string {
  return JSON.stringify({ v: PREFS_VERSION, prefs });
}

export type PrefsStore = {
  getSnapshot(): Prefs;
  getServerSnapshot(): Prefs;
  /** Al primer suscriptor (tras hidratar) lee el almacenamiento; escucha el evento `storage` si existe. */
  subscribe(listener: () => void): () => void;
  set(patch: Partial<Prefs>): void;
  reset(): void;
};

export function createPrefsStore(storage: StorageLike | null | undefined = undefined): PrefsStore {
  const backend = storage === undefined ? getLocalStorage() : storage;
  let snapshot: Prefs = DEFAULT_PREFS;
  let loaded = false;
  const listeners = new Set<() => void>();

  const publish = (next: Prefs) => {
    if (samePrefs(next, snapshot)) return;
    snapshot = next;
    for (const listener of [...listeners]) listener();
  };
  const read = (): Prefs => { try { return parsePrefs(backend?.getItem(PREFS_KEY)); } catch { return DEFAULT_PREFS; } };
  const write = () => { try { backend?.setItem(PREFS_KEY, serializePrefs(snapshot)); } catch { /* bloqueado: queda en memoria */ } };
  const onStorage = (event: { key?: string | null }) => { if (event.key === PREFS_KEY || event.key == null) publish(read()); };

  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => DEFAULT_PREFS,
    subscribe(listener) {
      listeners.add(listener);
      if (!loaded) { loaded = true; publish(read()); }
      const target = globalThis as unknown as Partial<EventTarget>;
      if (listeners.size === 1) target.addEventListener?.("storage", onStorage as EventListener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) target.removeEventListener?.("storage", onStorage as EventListener);
      };
    },
    set(patch) {
      const next = normalizePrefs({ ...snapshot, ...patch });
      if (samePrefs(next, snapshot)) return;
      publish(next);
      write();
    },
    reset() {
      publish(DEFAULT_PREFS);
      write();
    },
  };
}
