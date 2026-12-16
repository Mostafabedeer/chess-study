import type { Square } from "chess.js";
import type { BoardShape } from "@/src/lib/board/board";
import type { PgnNode, PgnTree } from "@/src/lib/chess/pgn";

const ANNOTATION_COLORS = ["green", "red", "blue", "yellow"] as const;

export function getPgnNodeShapes(node: PgnNode | null): BoardShape[] {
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

export function getPgnRootShapes(
  tree: Pick<PgnTree, "rootArrows" | "rootHighlights">,
): BoardShape[] {
  return [
    ...tree.rootArrows.map((arrow) => ({
      orig: arrow.from,
      dest: arrow.to,
      brush: arrow.color,
    })),
    ...tree.rootHighlights.map((highlight) => ({
      orig: highlight.square,
      brush: highlight.color,
    })),
  ];
}

export function getLiveSessionShapes(
  node: PgnNode | null,
  rootShapes: BoardShape[],
) {
  return (node ? getPgnNodeShapes(node) : rootShapes).map((shape) => ({
    orig: shape.orig,
    ...(shape.dest ? { dest: shape.dest } : {}),
    brush: shape.brush ?? "green",
  }));
}

export function getClearedShapesAfterClick(
  shapes: BoardShape[],
  button: number,
  shiftKey: boolean,
): BoardShape[] | null {
  return button === 0 && !shiftKey && shapes.length > 0 ? [] : null;
}

export function getPgnAnnotationsFromShapes(shapes: BoardShape[]) {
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
