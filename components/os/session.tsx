"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { getSessionStorage } from "@/lib/os/boot";
import { normalizeName } from "@/lib/os/prefs";
import type { AppId } from "@/lib/os/window-reducer";
import { EdavLogo } from "./logo";
import { useOsCommands, useOsPrefs } from "./os-commands";
import { useOsActions, useOsStatic } from "./os-context";

const SESSION_KEY = "edav-os:session";

export function Session({ deepLink, request, onEnter, onVisibilityChange }: {
  deepLink: boolean;
  request: number;
  onEnter: () => void;
  onVisibilityChange: (visible: boolean) => void;
}) {
  const { copy } = useOsStatic();
  const prefs = useOsPrefs();
  const commands = useOsCommands();
  const actions = useOsActions();
  const t = copy.boot;
  const name = useRef<HTMLInputElement>(null);
  const tourHeading = useRef<HTMLHeadingElement>(null);
  const entryFocus = useRef(false);
  const [firstVisit, setFirstVisit] = useState(false);
  const [entered, setEntered] = useState<number | null>(null);
  const login = request > 0 ? entered !== request : firstVisit && entered === null && !deepLink;
  const tour = entered !== null && !login && !deepLink && !prefs.onboardingSeen;
  const visible = login || tour;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        if (getSessionStorage()?.getItem(SESSION_KEY) === "entered") setEntered(0);
        else setFirstVisit(true);
      }
      catch { setFirstVisit(true); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    onVisibilityChange(visible);
    return () => onVisibilityChange(false);
  }, [onVisibilityChange, visible]);

  useEffect(() => {
    if (login && request > 0) name.current?.focus();
  }, [login, request]);

  useEffect(() => {
    if (login || !entryFocus.current) return;
    entryFocus.current = false;
    if (tour) tourHeading.current?.focus({ preventScroll: true });
    else commands.focusDesktop();
  }, [commands, login, tour]);

  function enter(displayName: string) {
    commands.setPref({ displayName: normalizeName(displayName) });
    try { getSessionStorage()?.setItem(SESSION_KEY, "entered"); } catch { /* The current mount still remembers. */ }
    entryFocus.current = true;
    setEntered(request);
    onEnter();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    enter(name.current?.value ?? "");
  }

  function dismiss(app?: AppId) {
    commands.setPref({ onboardingSeen: true });
    if (app) actions.open(app);
    else commands.focusDesktop();
  }

  if (login) return (
    <section className="os-session-panel os-session-panel--login" aria-labelledby="os-login-heading">
      <EdavLogo size={36}/>
      <form onSubmit={submit}>
        <h2 id="os-login-heading">{t.login}</h2>
        <label>{t.name}<input ref={name} className="xp-field" defaultValue={prefs.displayName} maxLength={32} autoComplete="off"/></label>
        <div className="os-session-panel__actions">
          <button type="submit" className="xp-button">{t.enter}</button>
          <button type="button" className="xp-button" onClick={() => enter("")}>{t.guest}</button>
        </div>
      </form>
    </section>
  );

  if (!tour) return null;
  return (
    <section className="os-session-panel" aria-labelledby="os-tour-heading">
      <div>
        <h2 ref={tourHeading} id="os-tour-heading" tabIndex={-1}>{t.tour}</h2>
        <p>{t.tourBody}</p>
        <div className="os-session-panel__actions">
          <button type="button" className="xp-button" onClick={() => dismiss("projects")}>{copy.apps.projects.title}</button>
          <button type="button" className="xp-button" onClick={() => dismiss("settings")}>{t.tourSettings}</button>
          <button type="button" className="xp-button" onClick={() => dismiss("terminal")}>{t.tourTerminal}</button>
          <button type="button" className="xp-button" onClick={() => dismiss()}>{t.tourSkip}</button>
        </div>
      </div>
    </section>
  );
}
