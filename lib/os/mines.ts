export const DIFFICULTIES = {
  beginner: { size: 9, mines: 10 },
  intermediate: { size: 12, mines: 24 },
  expert: { size: 16, mines: 40 },
} as const;

export type Difficulty = keyof typeof DIFFICULTIES;
type Phase = "ready" | "playing" | "won" | "lost";
export type MineGame = {
  difficulty: Difficulty;
  phase: Phase;
  board: readonly number[];
  revealed: ReadonlySet<number>;
  flags: ReadonlySet<number>;
  started: number;
  finished: number;
};

export function newGame(difficulty: Difficulty): MineGame {
  return { difficulty, phase: "ready", board: [], revealed: new Set(), flags: new Set(), started: 0, finished: 0 };
}

function neighbors(index: number, size: number): number[] {
  const row = Math.floor(index / size);
  const column = index % size;
  const result = [];
  for (let y = Math.max(0, row - 1); y <= Math.min(size - 1, row + 1); y++) {
    for (let x = Math.max(0, column - 1); x <= Math.min(size - 1, column + 1); x++) {
      const next = y * size + x;
      if (next !== index) result.push(next);
    }
  }
  return result;
}

function plant(size: number, mines: number, first: number, random: () => number): number[] {
  const safe = new Set([first, ...neighbors(first, size)]);
  const board = Array<number>(size * size).fill(0);
  const candidates = [...board.keys()].filter((index) => !safe.has(index));
  for (let index = 0; index < mines; index++) {
    const choice = index + Math.floor(random() * (candidates.length - index));
    [candidates[index], candidates[choice]] = [candidates[choice], candidates[index]];
    board[candidates[index]] = -1;
  }
  return board.map((value, index) => value === -1 ? value : neighbors(index, size).filter((cell) => board[cell] === -1).length);
}

function available(game: MineGame, index: number) {
  const { size } = DIFFICULTIES[game.difficulty];
  return (game.phase === "ready" || game.phase === "playing")
    && Number.isInteger(index) && index >= 0 && index < size * size && !game.revealed.has(index);
}

export function toggleFlag(game: MineGame, index: number): MineGame {
  if (!available(game, index)) return game;
  const flags = new Set(game.flags);
  if (!flags.delete(index)) {
    if (flags.size >= DIFFICULTIES[game.difficulty].mines) return game;
    flags.add(index);
  }
  return { ...game, flags };
}

export function reveal(game: MineGame, index: number, now: number, random = Math.random): MineGame {
  if (!available(game, index) || game.flags.has(index)) return game;
  const { size, mines } = DIFFICULTIES[game.difficulty];
  const board = game.phase === "ready" ? plant(size, mines, index, random) : game.board;
  const started = game.phase === "ready" ? now : game.started;
  const revealed = new Set(game.revealed);
  if (board[index] === -1) {
    revealed.add(index);
    return { ...game, board, revealed, started, finished: now, phase: "lost" };
  }
  const pending = [index];
  while (pending.length > 0) {
    const cell = pending.pop()!;
    if (revealed.has(cell) || game.flags.has(cell)) continue;
    revealed.add(cell);
    if (board[cell] === 0) pending.push(...neighbors(cell, size));
  }
  const won = revealed.size === board.length - mines;
  return { ...game, board, revealed, started, finished: won ? now : 0, phase: won ? "won" : "playing" };
}
