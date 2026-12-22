import { Chess } from "chess.js";
import type { Color, PieceSymbol, Square } from "chess.js";

export type BoardOrientation = "white" | "black";
export type CastlingRight = "K" | "Q" | "k" | "q";

export interface PositionPiece {
  color: Color;
  type: PieceSymbol;
}

export interface EditablePosition {
  board: Partial<Record<Square, PositionPiece>>;
  turn: Color;
  castlingRights: CastlingRight[];
  enPassantSquare: Square | null;
  halfmoveClock: number;
  fullmoveNumber: number;
  orientation: BoardOrientation;
}

export type PositionFenResult =
  | { ok: true; position: EditablePosition }
  | { ok: false; error: string };

export const STARTING_POSITION_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
export const EMPTY_POSITION_FEN = "8/8/8/8/8/8/8/8 w - - 0 1";

export const POSITION_PRESETS = [
  {
    id: "starting",
    label: "Starting position",
    fen: STARTING_POSITION_FEN,
  },
  { id: "empty", label: "Empty board", fen: EMPTY_POSITION_FEN },
  {
    id: "lucena",
    label: "Lucena position",
    fen: "4k2r/8/4K3/8/8/8/8/R7 w - - 0 1",
  },
  {
    id: "philidor",
    label: "Philidor position",
    fen: "8/8/6K1/4k3/8/8/8/R3r3 b - - 0 1",
  },
  {
    id: "opposition",
    label: "King and pawn: opposition",
    fen: "8/4k3/8/4K3/4P3/8/8/8 w - - 0 1",
  },
  {
    id: "rook-pawn",
    label: "Rook against pawn",
    fen: "7k/7p/5K2/8/8/8/8/R7 w - - 0 1",
  },
  {
    id: "back-rank",
    label: "Back rank mate",
    fen: "6k1/5ppp/8/8/8/8/4Q3/6K1 w - - 0 1",
  },
] as const;

const FILES = "abcdefgh";
const CASTLING_ORDER: CastlingRight[] = ["K", "Q", "k", "q"];
const PIECE_TYPES = new Set("pnbrqk");

export function createEmptyPosition(): EditablePosition {
  return {
    board: {},
    turn: "w",
    castlingRights: [],
    enPassantSquare: null,
    halfmoveClock: 0,
    fullmoveNumber: 1,
    orientation: "white",
  };
}

export function parsePalettePieceCode(pieceCode: string): PositionPiece | null {
  const match = /^([wb])([pnbrqk])$/i.exec(pieceCode);
  if (!match) return null;
  return {
    color: match[1].toLowerCase() as Color,
    type: match[2].toLowerCase() as PieceSymbol,
  };
}

export function parsePositionFen(input: string): PositionFenResult {
  if (typeof input !== "string" || input.trim().length === 0 || input.length > 128) {
    return { ok: false, error: "Enter a FEN of 128 characters or fewer." };
  }

  const fields = input.trim().split(/\s+/);
  if (fields.length !== 6) {
    return { ok: false, error: "A FEN must contain six fields." };
  }

  const [placement, turn, castling, enPassant, halfmove, fullmove] = fields;
  const ranks = placement.split("/");
  if (ranks.length !== 8) {
    return { ok: false, error: "The piece placement must contain eight ranks." };
  }

  const board: EditablePosition["board"] = {};
  for (const [rankIndex, rankText] of ranks.entries()) {
    let fileIndex = 0;
    for (const token of rankText) {
      if (/^[1-8]$/.test(token)) {
        fileIndex += Number(token);
        continue;
      }
      const type = token.toLowerCase() as PieceSymbol;
      if (!PIECE_TYPES.has(type) || fileIndex >= 8) {
        return { ok: false, error: "The piece placement contains an invalid square." };
      }
      const square = `${FILES[fileIndex]}${8 - rankIndex}` as Square;
      board[square] = { type, color: token === token.toUpperCase() ? "w" : "b" };
      fileIndex += 1;
    }
    if (fileIndex !== 8) {
      return { ok: false, error: "Each FEN rank must describe exactly eight squares." };
    }
  }

  if (turn !== "w" && turn !== "b") {
    return { ok: false, error: "The side to move must be w or b." };
  }

  const castlingRights = castling === "-" ? [] : [...castling] as CastlingRight[];
  if (
    (castling !== "-" && !/^[KQkq]+$/.test(castling)) ||
    new Set(castlingRights).size !== castlingRights.length
  ) {
    return { ok: false, error: "Castling rights must be -, K, Q, k, q, or a combination." };
  }

  const enPassantSquare = enPassant === "-" ? null : enPassant as Square;
  if (enPassant !== "-" && !/^[a-h][36]$/.test(enPassant)) {
    return { ok: false, error: "The en passant field must be -, or a square on rank 3 or 6." };
  }

  const halfmoveCount = Number(halfmove);
  const fullmoveCount = Number(fullmove);
  if (
    !/^\d+$/.test(halfmove) ||
    !/^\d+$/.test(fullmove) ||
    !Number.isSafeInteger(halfmoveCount) ||
    !Number.isSafeInteger(fullmoveCount) ||
    fullmoveCount < 1
  ) {
    return { ok: false, error: "The FEN move counters must be non-negative integers." };
  }

  return {
    ok: true,
    position: {
      board,
      turn,
      castlingRights: CASTLING_ORDER.filter((right) => castlingRights.includes(right)),
      enPassantSquare,
      halfmoveClock: halfmoveCount,
      fullmoveNumber: fullmoveCount,
      orientation: "white",
    },
  };
}

export function buildPositionFen(position: EditablePosition): string {
  const placement = Array.from({ length: 8 }, (_, rankIndex) => {
    let emptyCount = 0;
    let rank = "";
    for (const file of FILES) {
      const piece = position.board[`${file}${8 - rankIndex}` as Square];
      if (!piece) {
        emptyCount += 1;
        continue;
      }
      if (emptyCount) rank += String(emptyCount);
      emptyCount = 0;
      const letter = piece.color === "w" ? piece.type.toUpperCase() : piece.type;
      rank += letter;
    }
    if (emptyCount) rank += String(emptyCount);
    return rank;
  }).join("/");
  const castling = CASTLING_ORDER.filter((right) =>
    position.castlingRights.includes(right),
  ).join("") || "-";

  return [
    placement,
    position.turn,
    castling,
    position.enPassantSquare ?? "-",
    Math.max(0, Math.trunc(position.halfmoveClock)),
    Math.max(1, Math.trunc(position.fullmoveNumber)),
  ].join(" ");
}

export function getCastlingEligibility(
  position: EditablePosition,
): Record<CastlingRight, boolean> {
  return {
    K: hasPieces(position, "e1", "w", "k", "h1", "r"),
    Q: hasPieces(position, "e1", "w", "k", "a1", "r"),
    k: hasPieces(position, "e8", "b", "k", "h8", "r"),
    q: hasPieces(position, "e8", "b", "k", "a8", "r"),
  };
}

export function normalizeCastlingRights(position: EditablePosition): EditablePosition {
  const eligible = getCastlingEligibility(position);
  return {
    ...position,
    castlingRights: CASTLING_ORDER.filter(
      (right) => position.castlingRights.includes(right) && eligible[right],
    ),
  };
}

export function clearPiecesOfColor(
  position: EditablePosition,
  color: Color,
): EditablePosition {
  const board: EditablePosition["board"] = {};
  for (const [square, piece] of Object.entries(position.board) as [Square, PositionPiece][]) {
    if (piece.color !== color) board[square] = piece;
  }
  return normalizeCastlingRights({
    ...position,
    board,
    enPassantSquare: null,
  });
}

export function getEnPassantSquares(position: EditablePosition): Square[] {
  const rank = position.turn === "w" ? "6" : "3";
  const pawnRank = position.turn === "w" ? "5" : "4";
  const startRank = position.turn === "w" ? "7" : "2";
  const previousColor = oppositeColor(position.turn);
  const candidates: Square[] = [];

  if (position.halfmoveClock !== 0) return candidates;

  for (const file of FILES) {
    const target = `${file}${rank}` as Square;
    const movedPawn = position.board[`${file}${pawnRank}` as Square];
    if (
      position.board[target] ||
      position.board[`${file}${startRank}` as Square] ||
      movedPawn?.type !== "p" ||
      movedPawn.color !== previousColor
    ) {
      continue;
    }
    const index = FILES.indexOf(file);
    const canCapture = [index - 1, index + 1].some((adjacentIndex) => {
      const adjacentFile = FILES[adjacentIndex];
      if (!adjacentFile) return false;
      const pawn = position.board[`${adjacentFile}${pawnRank}` as Square];
      return pawn?.type === "p" && pawn.color === position.turn;
    });
    if (canCapture) candidates.push(target);
  }

  return candidates;
}

export function validatePosition(position: EditablePosition): string[] {
  const problems: string[] = [];
  const kings = { w: [] as Square[], b: [] as Square[] };
  for (const [square, piece] of Object.entries(position.board) as [Square, PositionPiece][]) {
    if (piece.type === "k") kings[piece.color].push(square);
    if (piece.type === "p" && (square[1] === "1" || square[1] === "8")) {
      problems.push("Pawns cannot be on the first or eighth rank.");
      break;
    }
  }

  if (kings.w.length !== 1) problems.push("White must have exactly one king.");
  if (kings.b.length !== 1) problems.push("Black must have exactly one king.");

  if (kings.w.length === 1 && kings.b.length === 1) {
    const white = getCoordinates(kings.w[0]);
    const black = getCoordinates(kings.b[0]);
    if (Math.abs(white.file - black.file) <= 1 && Math.abs(white.rank - black.rank) <= 1) {
      problems.push("The kings cannot be on adjacent squares.");
    }

    const fen = buildPositionFen(position);
    const chess = new Chess(fen, { skipValidation: true });
    const sideNotToMoveKing = position.turn === "w" ? kings.b[0] : kings.w[0];
    if (chess.isAttacked(sideNotToMoveKing, position.turn)) {
      problems.push("The side not to move cannot be in check.");
    }
  }

  const castlingEligibility = getCastlingEligibility(position);
  for (const right of position.castlingRights) {
    if (!castlingEligibility[right]) {
      const color = right === "K" || right === "Q" ? "White" : "Black";
      const rookSquare = right === "K" || right === "k" ? "h" : "a";
      const rank = color === "White" ? "1" : "8";
      problems.push(
        `${color} castling right ${right} requires the king on ${color === "White" ? "e1" : "e8"} and rook on ${rookSquare}${rank}.`,
      );
    }
  }

  if (
    position.enPassantSquare &&
    !getEnPassantSquares(position).includes(position.enPassantSquare)
  ) {
    problems.push("The en passant square must match a recent two-square pawn move and an adjacent capturing pawn.");
  }

  return problems;
}

export function validatePositionFen(fen: string): string[] {
  const parsed = parsePositionFen(fen);
  return parsed.ok ? validatePosition(parsed.position) : [parsed.error];
}

export function isLegalPositionFen(fen: string): boolean {
  return validatePositionFen(fen).length === 0;
}

export function createPositionPgn(fen: string): string {
  return `[SetUp "1"]\n[FEN "${fen}"]\n\n*`;
}

function hasPieces(
  position: EditablePosition,
  kingSquare: Square,
  kingColor: Color,
  kingType: PieceSymbol,
  rookSquare: Square,
  rookType: PieceSymbol,
): boolean {
  const king = position.board[kingSquare];
  const rook = position.board[rookSquare];
  return king?.color === kingColor && king.type === kingType &&
    rook?.color === kingColor && rook.type === rookType;
}

function getCoordinates(square: Square): { file: number; rank: number } {
  return { file: square.charCodeAt(0) - 97, rank: Number(square[1]) - 1 };
}

function oppositeColor(color: Color): Color {
  return color === "w" ? "b" : "w";
}