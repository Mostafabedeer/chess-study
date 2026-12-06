"use client";

import { useEffect, useRef } from "react";
import { Chessground } from "chessground";
import type { Api } from "chessground/api";
import type { Config } from "chessground/config";
import type { DrawBrushes, DrawShape } from "chessground/draw";
import type { Square } from "chess.js";
import "chessground/assets/chessground.base.css";
import "chessground/assets/chessground.cburnett.css";
import "./chess-board.css";

const EMPTY_SHAPES: DrawShape[] = [];
const ARROW_BRUSHES: DrawBrushes = {
  green: { key: "g", color: "#e8a33d", opacity: 0.9, lineWidth: 10 },
  red: { key: "r", color: "#e8a33d", opacity: 0.9, lineWidth: 10 },
  blue: { key: "b", color: "#e8a33d", opacity: 0.9, lineWidth: 10 },
  yellow: { key: "y", color: "#e8a33d", opacity: 0.9, lineWidth: 10 },
};

export interface ChessBoardProps {
  fen: string;
  orientation?: "white" | "black";
  lastMove?: [Square, Square] | null;
  shapes?: DrawShape[];
  viewOnly?: boolean;
}

export default function ChessBoard({
  fen,
  orientation = "white",
  lastMove,
  shapes = EMPTY_SHAPES,
  viewOnly = true,
}: ChessBoardProps) {
  const boardElement = useRef<HTMLDivElement>(null);
  const ground = useRef<Api | null>(null);

  useEffect(() => {
    if (!boardElement.current) return;
    const config: Config = {
      fen,
      orientation,
      lastMove: lastMove ?? undefined,
      viewOnly,
      coordinates: true,
      highlight: { lastMove: true },
      movable: { free: false },
      draggable: { enabled: !viewOnly },
      selectable: { enabled: !viewOnly },
      drawable: {
        enabled: false,
        visible: true,
        shapes,
        brushes: ARROW_BRUSHES,
      },
    };
    if (ground.current) {
      ground.current.set(config);
    } else {
      ground.current = Chessground(boardElement.current, config);
    }
  }, [fen, orientation, lastMove, shapes, viewOnly]);

  useEffect(() => {
    return () => {
      ground.current?.destroy();
      ground.current = null;
    };
  }, []);

  return (
    <div className="chess-board-frame">
      <div
        ref={boardElement}
        className="chess-board cg-wrap"
        role="img"
        aria-label={`Chess position, ${orientation} side at the bottom`}
      />
    </div>
  );
}
