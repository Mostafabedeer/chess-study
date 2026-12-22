import { Chess } from "chess.js";
import type { Square } from "chess.js";

export interface AppliedHomeworkMove {
  fen: string;
  lastMove: [Square, Square];
  san: string;
}

export interface ReplayedHomeworkLine {
  fen: string;
  lastMove: [Square, Square] | null;
  sans: string[];
}

export function applyHomeworkUciMove(
  fen: string,
  uci: string,
): AppliedHomeworkMove | null {
  const parsed = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(uci);
  if (!parsed) return null;
  try {
    const chess = new Chess(fen);
    const move = chess.move({
      from: parsed[1] as Square,
      to: parsed[2] as Square,
      ...(parsed[3] ? { promotion: parsed[3] as "q" | "r" | "b" | "n" } : {}),
    });
    return { fen: chess.fen(), lastMove: [move.from, move.to], san: move.san };
  } catch {
    return null;
  }
}

export function replayHomeworkUciLine(
  startingFen: string,
  moves: string[],
): ReplayedHomeworkLine | null {
  let fen = startingFen;
  let lastMove: [Square, Square] | null = null;
  const sans: string[] = [];
  for (const uci of moves) {
    const applied = applyHomeworkUciMove(fen, uci);
    if (!applied) return null;
    fen = applied.fen;
    lastMove = applied.lastMove;
    sans.push(applied.san);
  }
  return { fen, lastMove, sans };
}