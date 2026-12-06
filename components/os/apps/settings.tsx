"use client";

import { format } from "@/content/format";
import { AGENTS, CORNERS, CRT_LEVELS, type AgentId, type CrtLevel } from "@/lib/os/prefs";
import { SCREENSAVER_MINUTES, SCREENSAVER_MODES, toScreensaverMinutes, type ScreensaverMode } from "@/lib/os/screensaver";
import { cornerLabel, setAssistantCollapsed } from "../assistant";
import { useOsCommands, useOsPrefs } from "../os-commands";
import { useOsStatic } from "../os-context";
import styles from "./app-ui.module.css";

/**
 * Propiedades: sonido, efecto de pantalla, asistente y atajos opt-in (preferencias de `lib/os/prefs`,
 * persistidas por el shell) más «Restablecer ventanas» y la ayuda de atajos.
 */
export default function Settings() {
  const { copy } = useOsStatic();
  const prefs = useOsPrefs();
  const commands = useOsCommands();
  const t = copy.settings;
  const k = copy.shortcuts;
  const shortcuts = [
    [k.keyStart, k.openStart],
    [k.keyTaskbar, k.focusTaskbar],
    [k.keyDesktop, k.focusDesktop],
    [k.keyCycle, k.cycleWindows],
    [k.keyClose, k.closeWindow],
    [k.keyHelp, k.help],
  ] as const;
  return (
    <div className={styles.page}>
      <h3 className={styles.title}>{t.title}</h3>
      <fieldset className={styles.group}>
        <legend>{t.soundGroup}</legend>
        <label className={styles.check}>
          <input type="checkbox" checked={prefs.sound} onChange={(event) => commands.setPref({ sound: event.target.checked })}/>
          {t.sound}
        </label>
        <label className={styles.check}>
          {t.screenEffect}
          <select className="xp-field" value={prefs.screenEffect ? prefs.crtLevel : "off"} onChange={(event) => {
            const level = event.currentTarget.value as CrtLevel | "off";
            commands.setPref(level === "off" ? { screenEffect: false } : { screenEffect: true, crtLevel: level });
          }}>
            {(["off", ...CRT_LEVELS] as const).map((level) => <option key={level} value={level}>{t.crtLevels[level]}</option>)}
          </select>
        </label>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>{t.screensaverGroup}</legend>
        <label className={styles.check}>
          {t.screensaver}
          <select className="xp-field" value={prefs.screensaver} aria-describedby="os-screensaver-help" onChange={(event) => commands.setPref({ screensaver: event.currentTarget.value as ScreensaverMode })}>
            {SCREENSAVER_MODES.map((mode) => <option key={mode} value={mode}>{mode === "bounce" ? t.screensaverBounce : t.screensaverNone}</option>)}
          </select>
        </label>
        <label className={styles.check}>
          {t.screensaverWait}
          <select className="xp-field" value={prefs.screensaverMinutes} disabled={prefs.screensaver === "none"} onChange={(event) => commands.setPref({ screensaverMinutes: toScreensaverMinutes(Number(event.currentTarget.value)) })}>
            {SCREENSAVER_MINUTES.map((minutes) => <option key={minutes} value={minutes}>{format(t.screensaverMinutes, { minutes })}</option>)}
          </select>
        </label>
        <p id="os-screensaver-help" className={styles.hint}>{t.screensaverHelp}</p>
        <div className={styles.actions}>
          <button type="button" className="xp-button" onClick={commands.startScreensaver}>{t.screensaverPreview}</button>
        </div>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>{t.assistantGroup}</legend>
        <label className={styles.check}>
          {t.assistant}
          <select className="xp-field" value={prefs.assistant} onChange={(event) => {
            setAssistantCollapsed(false);
            commands.setPref({ assistant: event.currentTarget.value as AgentId | "none" });
          }}>
            <option value="none">{t.noAgent}</option>
            {Object.entries(AGENTS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={prefs.voice} disabled={!prefs.sound || prefs.assistant === "none"} onChange={(event) => commands.setPref({ voice: event.target.checked })}/>
          {t.agentVoice}
        </label>
        <fieldset className={styles.group} disabled={prefs.assistant === "none"}>
          <legend>{t.corners}</legend>
          {CORNERS.map((corner) => (
            <label key={corner} className={styles.check}>
              <input type="radio" name="os-assistant-corner" value={corner} checked={prefs.assistantCorner === corner} onChange={() => commands.setPref({ assistantCorner: corner })}/>
              {cornerLabel(corner, t)}
            </label>
          ))}
        </fieldset>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>{t.keyboardGroup}</legend>
        <label className={styles.check}>
          <input type="checkbox" checked={prefs.shortcuts} aria-describedby="os-shortcuts-help" onChange={(event) => commands.setPref({ shortcuts: event.target.checked })}/>
          {k.optIn}
        </label>
        <p id="os-shortcuts-help" className={styles.hint}>{k.optInHelp}</p>
        <section aria-label={t.shortcutsList}>
          <h4 className={styles.heading}>{k.title}</h4>
          <dl className={styles.keys}>
            {shortcuts.map(([keys, label]) => (
              <div key={keys} className={styles.keyrow}>
                <dt>{keys}</dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </section>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>{t.windowsGroup}</legend>
        <div className={styles.actions}>
          <button type="button" className="xp-button" onClick={commands.resetWindows}>{t.resetWindows}</button>
        </div>
      </fieldset>
    </div>
  );
}
