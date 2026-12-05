"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react";
import { initAgent } from "clippyjs";
import { RetroClippy } from "@/components/desktop/RetroClippy";
import type { AgentId } from "@/lib/os/prefs";
import { useOsPrefs } from "./os-commands";
import { useOsStatic } from "./os-context";

const loaders = {
  clippy: () => import("clippyjs/agents/clippy"),
  bonzi: () => import("clippyjs/agents/bonzi"),
  f1: () => import("clippyjs/agents/f1"),
  genie: () => import("clippyjs/agents/genie"),
  genius: () => import("clippyjs/agents/genius"),
  links: () => import("clippyjs/agents/links"),
  merlin: () => import("clippyjs/agents/merlin"),
  peedy: () => import("clippyjs/agents/peedy"),
  rocky: () => import("clippyjs/agents/rocky"),
  rover: () => import("clippyjs/agents/rover"),
};

type Agent = Awaited<ReturnType<typeof initAgent>>;
type NativeFrame = { duration: number };
type Reaction = "click" | "terminal" | "contact";
const WAITING_FOR_EXIT = 1;
const ANIMATION_TIMEOUT_MARGIN_MS = 7_000;
const animations: Record<Reaction, readonly string[]> = {
  click: ["ClickedOn", "Greet", "Wave", "Pleased"],
  terminal: ["Congratulate", "Acknowledge", "Pleased"],
  contact: ["Writing", "Explain", "Thinking", "Acknowledge"],
};

function muteAgent(agent: Agent, muted: boolean) {
  for (const audio of Object.values(agent._animator._sounds)) {
    audio.muted = muted;
    if (muted) { audio.pause(); audio.currentTime = 0; }
  }
}

export function ClippyAgent({ agent: id, ...props }: ComponentProps<typeof RetroClippy> & { agent: AgentId }) {
  const { locale, copy } = useOsStatic();
  const { sound, voice } = useOsPrefs();
  const muted = useRef(!sound);
  const frameSound = useRef(false);
  const instance = useRef<Agent | null>(null);
  const stopTimer = useRef<number | undefined>(undefined);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const [host, setHost] = useState<HTMLSpanElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    muted.current = !sound;
    if (instance.current) muteAgent(instance.current, !sound);
    if ((!sound || !voice) && speech.current) window.speechSynthesis?.cancel();
  }, [sound, voice]);

  useEffect(() => {
    if (!host) return;
    let canceled = false;
    void loaders[id]().then(({ default: assets }) => initAgent(assets)).then((agent) => {
      if (canceled) { agent.dispose(); return; }
      instance.current = agent;
      // clippyjs 0.1.0 mounts in body. Keep its native renderer inside our focus-safe draggable host.
      window.removeEventListener("resize", agent._resizeHandle);
      agent._el.className = "os-agent-native";
      host.append(agent._el);
      const playFrameSound = agent._animator._playSound.bind(agent._animator);
      agent._animator._playSound = () => {
        if (frameSound.current && !muted.current) playFrameSound();
      };
      muteAgent(agent, muted.current);
      agent.show(true);
      agent.pause();
    }).catch(() => { if (!canceled) setFailed(true); });
    return () => {
      canceled = true;
      frameSound.current = false;
      window.clearTimeout(stopTimer.current);
      instance.current?.dispose();
      instance.current = null;
      if (speech.current) window.speechSynthesis?.cancel();
    };
  }, [host, id]);

  const react = useCallback((event: Reaction) => {
    const agent = instance.current;
    if (!agent || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const name = animations[event].find((candidate) => agent.hasAnimation(candidate))
      ?? agent.animations().find((candidate) => !/^(idle|show|hide|move)/i.test(candidate));
    if (!name) return;
    window.clearTimeout(stopTimer.current);
    agent.pause();
    const animator = agent._animator;
    const frames: readonly NativeFrame[] = animator._data.animations[name].frames;
    const duration = frames.reduce((total, frame) => total + frame.duration, 0);
    // Drive the native frames directly so the library doesn't schedule random idle animations.
    const rest = () => {
      frameSound.current = false;
      agent.pause();
      const idle = agent.animations().find((candidate) => /^Idle/i.test(candidate));
      if (idle) { animator.showAnimation(idle, undefined); agent.resume(); agent.pause(); }
    };
    stopTimer.current = window.setTimeout(() => {
      // Some native sequences loop until the renderer is asked to take their exit branch.
      animator.exitAnimation();
      stopTimer.current = window.setTimeout(rest, ANIMATION_TIMEOUT_MARGIN_MS);
    }, duration);
    frameSound.current = true;
    animator.showAnimation(name, (_name: string, state: number) => {
      if (state === WAITING_FOR_EXIT) { animator.exitAnimation(); return; }
      agent.pause();
      window.clearTimeout(stopTimer.current);
      const finalFrame: NativeFrame | undefined = animator._currentFrame;
      stopTimer.current = window.setTimeout(rest, finalFrame?.duration ?? 0);
    });
    agent.resume();
  }, []);

  useEffect(() => {
    const onTerminal = () => react("terminal");
    const onContact = () => react("contact");
    window.addEventListener("edav:terminal-complete", onTerminal);
    window.addEventListener("edav:contact-help", onContact);
    return () => {
      window.removeEventListener("edav:terminal-complete", onTerminal);
      window.removeEventListener("edav:contact-help", onContact);
    };
  }, [react]);

  const interact = () => {
    react("click");
    if (!sound || !voice || !window.speechSynthesis) return;
    if (speech.current) window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(props.copy.idle);
    utterance.lang = locale === "es" ? "es-CO" : "en-US";
    speech.current = utterance;
    utterance.onend = utterance.onerror = () => { if (speech.current === utterance) speech.current = null; };
    window.speechSynthesis.speak(utterance);
  };

  return (
    <RetroClippy {...props} onInteract={interact} character={
      <span ref={setHost} className="os-agent-sprite" aria-hidden="true" title={failed ? copy.settings.agentUnavailable : undefined}>
        {failed ? "?" : null}
      </span>
    }/>
  );
}
