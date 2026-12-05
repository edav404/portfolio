"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { format } from "@/content/format";
import { DIFFICULTIES, newGame, reveal, toggleFlag, type Difficulty } from "@/lib/os/mines";
import { getLocalStorage } from "@/lib/os/persistence";
import { useOsActions, useOsStatic } from "../os-context";
import { useWindowHidden } from "./window-visibility";
import styles from "./mines.module.css";

type Records = Partial<Record<Difficulty, number>>;
const RECORDS_KEY = "edav-os:mines:records";
const levels = Object.keys(DIFFICULTIES) as Difficulty[];

function readRecords(): Records {
  try {
    const saved: unknown = JSON.parse(getLocalStorage()?.getItem(RECORDS_KEY) ?? "{}");
    if (!saved || typeof saved !== "object") return {};
    return Object.fromEntries(levels.flatMap((level) => {
      const seconds = (saved as Record<string, unknown>)[level];
      return typeof seconds === "number" && Number.isSafeInteger(seconds) && seconds > 0 ? [[level, seconds]] : [];
    }));
  } catch { return {}; }
}

export default function Mines() {
  const { copy } = useOsStatic();
  const { announce } = useOsActions();
  const t = copy.mines;
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const hidden = useWindowHidden(root);
  const [game, setGame] = useState(() => newGame("beginner"));
  const [records, setRecords] = useState<Records>({});
  const [flagMode, setFlagMode] = useState(false);
  const [target, setTarget] = useState(0);
  const [time, setTime] = useState(0);
  const { size, mines } = DIFFICULTIES[game.difficulty];
  const ended = game.phase === "won" || game.phase === "lost";
  const seconds = ended ? Math.max(1, Math.floor((game.finished - game.started) / 1000)) : time;
  const best = records[game.difficulty];

  useEffect(() => {
    const timer = window.setTimeout(() => setRecords(readRecords()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (hidden || game.phase !== "playing") return;
    const update = () => setTime(Math.floor((performance.now() - game.started) / 1000));
    const timer = window.setInterval(update, 250);
    return () => window.clearInterval(timer);
  }, [game.phase, game.started, hidden]);

  function reset(difficulty: Difficulty) {
    setGame(newGame(difficulty));
    setFlagMode(false);
    setTarget(0);
    setTime(0);
  }

  function uncover(index: number, now: number) {
    const next = reveal(game, index, now);
    setGame(next);
    if (next === game) return;
    if (next.phase === "lost") announce(t.lost);
    if (next.phase !== "won") return;
    const elapsed = Math.max(1, Math.floor((next.finished - next.started) / 1000));
    const saved = { ...records, ...readRecords() };
    const previous = saved[game.difficulty];
    if (previous === undefined || elapsed < previous) {
      saved[game.difficulty] = elapsed;
      setRecords(saved);
      try { getLocalStorage()?.setItem(RECORDS_KEY, JSON.stringify(saved)); } catch { /* Keep the in-memory record. */ }
      announce(t.record);
    } else announce(t.won);
  }

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key.toLowerCase() === "f") {
      event.preventDefault();
      setGame((current) => toggleFlag(current, index));
      return;
    }
    const x = index % size;
    const y = Math.floor(index / size);
    const offsets: Record<string, number> = {
      ArrowLeft: x > 0 ? -1 : 0, ArrowRight: x < size - 1 ? 1 : 0,
      ArrowUp: y > 0 ? -size : 0, ArrowDown: y < size - 1 ? size : 0,
      Home: -x, End: size - 1 - x,
    };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    grid.current?.querySelector<HTMLButtonElement>(`[data-cell="${index + offsets[event.key]}"]`)?.focus();
  }

  return (
    <section ref={root} className={styles.game} aria-label={copy.apps.mines.title} data-phase={game.phase}>
      <div className={styles.controls}>
        <label>{t.difficulty} <select value={game.difficulty} onChange={(event) => reset(event.currentTarget.value as Difficulty)}>
          {levels.map((level) => <option key={level} value={level}>{t[level]}</option>)}
        </select></label>
        <button type="button" className="xp-button" onClick={() => reset(game.difficulty)}>{t.restart}</button>
        <button type="button" className="xp-button" aria-pressed={flagMode} onClick={() => setFlagMode((enabled) => !enabled)}>{t.flagMode}</button>
      </div>
      <div className={styles.readout}>
        <span>{format(t.left, { count: mines - game.flags.size })}</span>
        <span>{format(t.elapsed, { seconds })}</span>
        {best !== undefined && <span>{format(t.best, { seconds: best })}</span>}
      </div>
      <p className={styles.status}>{game.phase === "won" ? t.won : game.phase === "lost" ? t.lost : t.help}</p>
      <div className={styles.scroll}>
        <div className={styles.board} ref={grid} role="group" aria-label={t.board} style={{ gridTemplateColumns: `repeat(${size}, var(--mine-size))` }}>
          {Array.from({ length: size * size }, (_, index) => {
            const open = game.revealed.has(index);
            const marked = game.flags.has(index);
            const value = game.board[index];
            const mine = value === -1 && (ended || open);
            const state = mine ? t.mine : marked ? t.flag : open ? format(t.open, { count: value }) : t.closed;
            return (
              <button type="button" key={index} data-cell={index} data-open={open || mine} data-mine={mine}
                data-marked={marked} data-value={open ? value : undefined} tabIndex={target === index ? 0 : -1}
                aria-label={format(t.cell, { row: Math.floor(index / size) + 1, column: index % size + 1, state })}
                aria-disabled={ended || open}
                onFocus={() => setTarget(index)} onKeyDown={(event) => move(event, index)}
                onClick={(event) => flagMode ? setGame((current) => toggleFlag(current, index)) : uncover(index, event.timeStamp)}
                onContextMenu={(event) => { event.preventDefault(); setGame((current) => toggleFlag(current, index)); }}>
                {mine ? "✹" : marked ? "⚑" : open ? (value === 0 ? "·" : value) : ""}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
