import type { DrawShape } from "chessground/draw";
import type { Square } from "chess.js";
import type { PgnNode } from "@/src/lib/chess/pgn";

const ANNOTATION_COLORS = ["green", "red", "blue", "yellow"] as const;

export function getPgnNodeShapes(node: PgnNode | null): DrawShape[] {
  if (!node) return [];
  return [
    ...node.arrows.map((arrow) => ({
      orig: arrow.from,
      dest: arrow.to,
      brush: arrow.color,
    })),
    ...node.highlights.map((highlight) => ({
      orig: highlight.square,
      brush: highlight.color,
    })),
  ];
}

export function getPgnAnnotationsFromShapes(shapes: DrawShape[]) {
  const arrows: PgnNode["arrows"] = [];
  const highlights: PgnNode["highlights"] = [];

  for (const shape of shapes) {
    if (!ANNOTATION_COLORS.includes(shape.brush as (typeof ANNOTATION_COLORS)[number])) {
      continue;
    }
    const color = shape.brush as PgnNode["arrows"][number]["color"];

    if (shape.dest && shape.dest !== shape.orig) {
      arrows.push({ from: shape.orig as Square, to: shape.dest as Square, color });
    } else {
      highlights.push({ square: shape.orig as Square, color });
    }
  }

  return { arrows, highlights };
}
