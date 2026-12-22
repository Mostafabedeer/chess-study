import { Chess, type Square } from "chess.js";

export type ExerciseCheckmateMoveSet = {
  prefix: string[];
  moves: string[];
};

export type ExerciseLinesValidation =
  | { ok: true; lines: string[][] }
  | { ok: false; error: string };

const UCI_MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const MAX_SOLUTION_LINES = 24;
const MAX_SOLUTION_PLIES = 240;

export function isValidExerciseFen(fen: string): boolean {
  if (typeof fen !== "string" || fen.length > 128) return false;
  try {
    new Chess(fen);
    return true;
  } catch {
    return false;
  }
}

export function getExerciseQuestion(fen: string): string {
  try {
    const side = new Chess(fen).turn();
    return `${side === "w" ? "White" : "Black"} to move. Find the best move.`;
  } catch {
    return "White to move. Find the best move.";
  }
}

export function validateExerciseLines(
  fen: string,
  input: unknown,
): ExerciseLinesValidation {
  if (!isValidExerciseFen(fen)) {
    return { ok: false, error: "Enter a valid chess position (FEN)." };
  }
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_SOLUTION_LINES) {
    return {
      ok: false,
      error: `Add between 1 and ${MAX_SOLUTION_LINES} correct solution lines.`,
    };
  }

  const lines: string[][] = [];
  for (const [lineIndex, rawLine] of input.entries()) {
    if (
      !Array.isArray(rawLine) ||
      rawLine.length === 0 ||
      rawLine.length > MAX_SOLUTION_PLIES ||
      !rawLine.every((move) => typeof move === "string" && UCI_MOVE.test(move))
    ) {
      return {
        ok: false,
        error: `Solution line ${lineIndex + 1} must contain legal moves.`,
      };
    }

    const game = new Chess(fen);
    const line: string[] = [];
    for (const move of rawLine as string[]) {
      const played = playUciMove(game, move);
      if (!played) {
        return {
          ok: false,
          error: `Solution line ${lineIndex + 1} has an illegal move: ${move}.`,
        };
      }
      line.push(move);
    }
    lines.push(line);
  }

  return { ok: true, lines };
}

export function buildCheckmateMoveSets(
  fen: string,
  lines: string[][],
): ExerciseCheckmateMoveSet[] {
  const candidates = new Map<string, Set<string>>();
  for (const line of lines) {
    const game = new Chess(fen);
    const prefix: string[] = [];
    addCheckmatesAtPosition(game, prefix, candidates);

    for (const [index, uci] of line.entries()) {
      if (!playUciMove(game, uci)) break;
      prefix.push(uci);
      if ((index + 1) % 2 === 0) {
        addCheckmatesAtPosition(game, prefix, candidates);
      }
    }
  }

  return [...candidates.entries()].map(([key, moves]) => ({
    prefix: JSON.parse(key) as string[],
    moves: [...moves],
  }));
}

export function getExercisePosition(
  fen: string,
  moves: string[],
): string | null {
  try {
    const game = new Chess(fen);
    for (const move of moves) {
      if (!playUciMove(game, move)) return null;
    }
    return game.fen();
  } catch {
    return null;
  }
}

export function getExerciseStartingPosition(
  fen: string,
  lines: string[][],
  startMoveIndex: number | null,
): string | null {
  if (startMoveIndex === null) return fen;
  const firstLine = lines[0];
  if (
    !Number.isInteger(startMoveIndex) ||
    startMoveIndex < 0 ||
    !firstLine ||
    firstLine.length <= startMoveIndex
  ) {
    return null;
  }
  return getExercisePosition(fen, firstLine.slice(0, startMoveIndex));
}

export function getExerciseStartingPoint(
  fen: string,
  lines: string[][],
  lineIndex: number,
  moveIndex: number,
): { lines: string[][]; activeLineIndex: number; startMoveIndex: number } | null {
  const selectedLine = lines[lineIndex];
  if (!selectedLine || moveIndex < 0 || moveIndex >= selectedLine.length) return null;

  const prefix = selectedLine.slice(0, moveIndex);
  if (!getExercisePosition(fen, prefix)) return null;

  const compatibleLines = lines
    .map((line, index) => ({
      index,
      line,
      matches: prefix.every((move, prefixIndex) => line[prefixIndex] === move),
    }))
    .filter(({ matches, line }) => matches && line.length > 0);
  const activeLineIndex = compatibleLines.findIndex(({ index }) => index === lineIndex);

  if (activeLineIndex < 0) return null;
  return {
    lines: compatibleLines.map(({ line }) => line),
    activeLineIndex,
    startMoveIndex: moveIndex,
  };
}

export function isValidExerciseStartMoveIndex(
  startMoveIndex: number | null,
  lines: string[][],
): boolean {
  if (startMoveIndex === null) return true;
  if (!Number.isInteger(startMoveIndex) || startMoveIndex < 0 || lines.length === 0) return false;
  const firstLine = lines[0];
  return lines.every((line) =>
    line.length > startMoveIndex &&
    line.slice(0, startMoveIndex).every((move, index) => move === firstLine[index]),
  );
}

export function getUciMove(
  from: Square,
  to: Square,
  promotion?: string,
): string {
  return `${from}${to}${promotion ?? ""}`;
}

function addCheckmatesAtPosition(
  game: Chess,
  prefix: string[],
  candidates: Map<string, Set<string>>,
): void {
  const mates = new Set<string>();
  for (const move of game.moves({ verbose: true })) {
    const next = new Chess(game.fen());
    next.move({
      from: move.from,
      to: move.to,
      ...(move.promotion ? { promotion: move.promotion } : {}),
    });
    if (next.isCheckmate()) {
      mates.add(getUciMove(move.from, move.to, move.promotion));
    }
  }
  if (mates.size === 0) return;

  const key = JSON.stringify(prefix);
  const current = candidates.get(key) ?? new Set<string>();
  for (const move of mates) current.add(move);
  candidates.set(key, current);
}

function playUciMove(game: Chess, uci: string): boolean {
  if (!UCI_MOVE.test(uci)) return false;
  try {
    return Boolean(
      game.move({
        from: uci.slice(0, 2) as Square,
        to: uci.slice(2, 4) as Square,
        ...(uci.length === 5 ? { promotion: uci[4] as "q" | "r" | "b" | "n" } : {}),
      }),
    );
  } catch {
    return false;
  }
}