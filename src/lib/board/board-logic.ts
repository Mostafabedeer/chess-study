import { Chess, type PieceSymbol, type Square } from "chess.js";
import type {
  Arrow,
  BoardOrientation,
  BoardShape,
} from "@/src/lib/board/board";

export interface BoardRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface BoardModifiers {
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
}

const FILES = "abcdefgh";

export const BOARD_BRUSH_COLORS = {
  green: "#15781B",
  red: "#882020",
  blue: "#003088",
  yellow: "#e68f00",
} as const;

export function getBoardArrows(
  shapes: BoardShape[],
  bestMove?: { from: Square; to: Square } | null,
  bestMoveColor = "#ffaa00",
): Arrow[] {
  const arrows: Arrow[] = [];
  const routes = new Set<string>();

  for (const shape of shapes) {
    if (!shape.dest || shape.dest === shape.orig) continue;
    const route = `${shape.orig}-${shape.dest}`;
    if (routes.has(route)) continue;
    routes.add(route);
    const brush = shape.brush as keyof typeof BOARD_BRUSH_COLORS;
    arrows.push({
      startSquare: shape.orig,
      endSquare: shape.dest,
      color: BOARD_BRUSH_COLORS[brush] ?? BOARD_BRUSH_COLORS.green,
    });
  }

  if (bestMove && bestMove.from !== bestMove.to) {
    const route = `${bestMove.from}-${bestMove.to}`;
    if (!routes.has(route)) {
      arrows.push({
        startSquare: bestMove.from,
        endSquare: bestMove.to,
        color: bestMoveColor,
      });
    }
  }

  return arrows;
}

export function getVisibleBoardShapes(
  shapes: BoardShape[],
  temporaryShapes: BoardShape[],
  drawing: "save" | "temporary" | "off",
  hidden = false,
  visibleShapes: BoardShape[] | null = null,
): BoardShape[] {
  const allShapes = drawing === "temporary"
    ? [...shapes, ...temporaryShapes]
    : shapes;
  if (visibleShapes !== null) {
    return allShapes.filter((shape) =>
      visibleShapes.some((visibleShape) =>
        shape.orig === visibleShape.orig &&
        (shape.dest ?? null) === (visibleShape.dest ?? null) &&
        (shape.brush ?? "green") === (visibleShape.brush ?? "green"),
      ),
    );
  }
  return hidden ? [] : allShapes;
}

export function getSquareAtPoint(
  clientX: number,
  clientY: number,
  rect: BoardRect,
  orientation: BoardOrientation,
): Square | null {
  if (rect.width <= 0 || rect.height <= 0) return null;

  const column = Math.floor(((clientX - rect.left) / rect.width) * 8);
  const row = Math.floor(((clientY - rect.top) / rect.height) * 8);
  if (column < 0 || column > 7 || row < 0 || row > 7) return null;

  const file = orientation === "white" ? column : 7 - column;
  const rank = orientation === "white" ? 7 - row : row;
  return `${FILES[file]}${rank + 1}` as Square;
}

export function getSquareCenter(
  square: Square,
  orientation: BoardOrientation,
): { x: number; y: number } {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const column = orientation === "white" ? file : 7 - file;
  const row = orientation === "white" ? 7 - rank : rank;

  return {
    x: ((column + 0.5) / 8) * 100,
    y: ((row + 0.5) / 8) * 100,
  };
}

export function isLightSquare(square: Square): boolean {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return (file + rank) % 2 === 1;
}

export function getBrushColor(modifiers: BoardModifiers) {
  const red = Boolean(modifiers.ctrlKey || modifiers.shiftKey);
  const blue = Boolean(modifiers.altKey || modifiers.metaKey);
  if (red && blue) return "yellow" as const;
  if (red) return "red" as const;
  if (blue) return "blue" as const;
  return "green" as const;
}

export function toggleBoardShape(
  shapes: BoardShape[],
  shape: BoardShape,
): BoardShape[] {
  const matchingIndex = shapes.findIndex(
    (current) =>
      current.orig === shape.orig &&
      (current.dest ?? null) === (shape.dest ?? null) &&
      (current.brush ?? "green") === (shape.brush ?? "green") &&
      (current.by ?? null) === (shape.by ?? null),
  );

  if (matchingIndex < 0) return [...shapes, shape];
  return shapes.filter((_, index) => index !== matchingIndex);
}

export function getLegalDestinations(fen: string): Map<Square, Square[]> {
  const chess = new Chess(fen);
  const destinations = new Map<Square, Square[]>();

  for (const move of chess.moves({ verbose: true })) {
    const squares = destinations.get(move.from) ?? [];
    if (!squares.includes(move.to)) squares.push(move.to);
    destinations.set(move.from, squares);
  }

  return destinations;
}

export function getPromotionChoices(
  fen: string,
  from: Square,
  to: Square,
): PieceSymbol[] {
  const chess = new Chess(fen);
  const choices = chess
    .moves({ square: from, verbose: true })
    .filter((move) => move.to === to && move.promotion)
    .map((move) => move.promotion as PieceSymbol);

  return (["q", "r", "b", "n"] as PieceSymbol[]).filter((piece) =>
    choices.includes(piece),
  );
}

export function getCheckedSquare(fen: string): Square | null {
  const chess = new Chess(fen);
  if (!chess.isCheck()) return null;

  const color = chess.turn();
  const board = chess.board();
  for (let row = 0; row < board.length; row += 1) {
    for (let column = 0; column < board[row].length; column += 1) {
      const piece = board[row][column];
      if (piece?.type === "k" && piece.color === color) {
        return `${FILES[column]}${8 - row}` as Square;
      }
    }
  }

  return null;
}