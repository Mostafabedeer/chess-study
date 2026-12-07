import type { DrawShape } from "chessground/draw";
import type { PgnNode } from "@/src/lib/chess/pgn";

const ANNOTATION_COLORS = {
  green: "#4fb3a3",
  red: "#6b2f2f",
  yellow: "#e8a33d",
  blue: "#7c8bb4",
} as const;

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
      customSvg: {
        center: "orig" as const,
        html: `<rect x="0" y="0" width="100" height="100" fill="${ANNOTATION_COLORS[highlight.color]}" fill-opacity="0.38" />`,
      },
    })),
  ];
}
