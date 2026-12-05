import { describe, expect, it } from "vitest";
import { DIFFICULTIES, newGame, reveal, toggleFlag, type Difficulty } from "@/lib/os/mines";

describe("Buscaminas", () => {
  it.each(Object.keys(DIFFICULTIES) as Difficulty[])("protege el primer clic y genera la dificultad %s", (level) => {
    const { size, mines } = DIFFICULTIES[level];
    const first = size + 1;
    const game = reveal(newGame(level), first, 50, () => 0);
    expect(game.board).toHaveLength(size * size);
    expect(game.board.filter((cell) => cell === -1)).toHaveLength(mines);
    expect(game.board[first]).toBe(0);
    expect(game.revealed.size).toBeGreaterThan(1);
    expect(game.started).toBe(50);
  });

  it("protege una casilla marcada y termina al revelar una mina", () => {
    const ready = toggleFlag(newGame("beginner"), 0);
    expect(reveal(ready, 0, 50)).toBe(ready);
    const game = reveal(ready, 10, 70, () => 0);
    const mine = game.board.indexOf(-1);
    const lost = reveal(game, mine, 900);
    expect(lost).toMatchObject({ phase: "lost", finished: 900 });
    expect(toggleFlag(lost, 30)).toBe(lost);
  });

  it("gana al revelar todas las casillas seguras y registra el tiempo final", () => {
    const ready = toggleFlag(newGame("beginner"), 80);
    const first = toggleFlag(reveal(ready, 40, 100, () => 0), 80);
    const done = first.board.reduce((game, cell, index) => cell < 0 ? game : reveal(game, index, 1500), first);
    expect(done).toMatchObject({ phase: "won", finished: 1500 });
    expect(done.revealed.size).toBe(71);
    expect(reveal(done, done.board.indexOf(-1), 2000)).toBe(done);
  });
});
