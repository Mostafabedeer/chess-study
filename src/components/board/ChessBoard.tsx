"use client";

import { useEffect, useRef } from "react";
import { Chessground } from "chessground";
import type { Api } from "chessground/api";
import type { Config } from "chessground/config";
import type { DrawBrushes, DrawShape } from "chessground/draw";
import type { Square } from "chess.js";
import { MOVE_QUALITY_COLOR_TOKENS, type MoveQualitySymbol } from "@/src/lib/chess/annotations";
import type { PgnAnnotationColor } from "@/src/lib/chess/pgn";
import "chessground/assets/chessground.base.css";
import "./chess-board.css";

const EMPTY_SHAPES: DrawShape[] = [];
const ARROW_BRUSHES: DrawBrushes = {
  green: { key: "g", color: "#4fb3a3", opacity: 0.9, lineWidth: 10 },
  red: { key: "r", color: "#6b2f2f", opacity: 0.9, lineWidth: 10 },
  blue: { key: "b", color: "#7c8bb4", opacity: 0.9, lineWidth: 10 },
  yellow: { key: "y", color: "#e8a33d", opacity: 0.9, lineWidth: 10 },
};

export interface ChessBoardProps {
  fen: string;
  orientation?: "white" | "black";
  lastMove?: [Square, Square] | null;
  annotationSquare?: Square | null;
  moveAnnotation?: MoveQualitySymbol | null;
  showMoveAnnotations?: boolean;
  showCoordinates?: boolean;
  shapes?: DrawShape[];
  viewOnly?: boolean;
  legalDests?: Map<Square, Square[]>;
  onMove?: (from: Square, to: Square) => boolean | void;
  drawingTool?: "arrow" | "highlight" | null;
  drawingColor?: PgnAnnotationColor;
  onDraw?: (
    kind: "arrow" | "highlight",
    from: Square,
    to: Square | null,
    color: PgnAnnotationColor,
  ) => void;
}

export default function ChessBoard({
  fen,
  orientation = "white",
  lastMove,
  annotationSquare,
  moveAnnotation,
  showMoveAnnotations = true,
  showCoordinates = true,
  shapes = EMPTY_SHAPES,
  viewOnly = true,
  legalDests,
  onMove,
  drawingTool = null,
  drawingColor = "yellow",
  onDraw,
}: ChessBoardProps) {
  const boardElement = useRef<HTMLDivElement>(null);
  const ground = useRef<Api | null>(null);
  const fenRef = useRef(fen);
  const onMoveRef = useRef(onMove);
  const onDrawRef = useRef(onDraw);
  const drawingToolRef = useRef(drawingTool);
  const drawingColorRef = useRef(drawingColor);
  const pointerStart = useRef<{
    pointerId: number;
    from: Square;
    button: number;
  } | null>(null);

  useEffect(() => {
    fenRef.current = fen;
    onMoveRef.current = onMove;
    onDrawRef.current = onDraw;
    drawingToolRef.current = drawingTool;
    drawingColorRef.current = drawingColor;
  }, [fen, onMove, onDraw, drawingTool, drawingColor]);

  useEffect(() => {
    if (!boardElement.current) return;
    const turnColor = fen.split(" ")[1] === "b" ? "black" : "white";
    const config: Config = {
      fen,
      orientation,
      turnColor,
      lastMove: lastMove ?? undefined,
      viewOnly,
      coordinates: showCoordinates,
      highlight: { lastMove: true },
      movable: {
        free: false,
        color: viewOnly ? undefined : turnColor,
        dests: legalDests ? new Map(legalDests) : undefined,
        events: {
          after: (from, to) => {
            const result = onMoveRef.current?.(from as Square, to as Square);
            if (result === false) ground.current?.set({ fen: fenRef.current });
          },
        },
      },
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
  }, [fen, orientation, lastMove, shapes, viewOnly, legalDests, showCoordinates]);

  function squareAt(clientX: number, clientY: number): Square | null {
    const element = boardElement.current;
    if (!element) return null;
    const bounds = element.getBoundingClientRect();
    const col = Math.floor(((clientX - bounds.left) / bounds.width) * 8);
    const row = Math.floor(((clientY - bounds.top) / bounds.height) * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    const file = orientation === "white" ? col : 7 - col;
    const rank = orientation === "white" ? 7 - row : row;
    return `${String.fromCharCode(97 + file)}${rank + 1}` as Square;
  }

  function startDrawing(
    event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
    pointerId: number,
  ) {
    if (viewOnly) return;
    if (pointerId === -1 && pointerStart.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const isRightClick = event.button === 2;
    const tool = drawingToolRef.current;
    if (!isRightClick && !tool) return;
    const from = squareAt(event.clientX, event.clientY);
    if (!from) return;
    event.preventDefault();
    event.stopPropagation();
    pointerStart.current = { pointerId, from, button: event.button };
    if ("setPointerCapture" in event.currentTarget && "pointerId" in event) {
      event.currentTarget.setPointerCapture(pointerId);
    }
  }

  function stopDrawingEvent(
    event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
  ) {
    if (!pointerStart.current) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function endDrawing(
    event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
    pointerId: number,
  ) {
    const start = pointerStart.current;
    if (!start || (start.pointerId !== pointerId && start.pointerId !== -1)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    pointerStart.current = null;
    const to = squareAt(event.clientX, event.clientY);
    if (!to) return;
    finishDrawing(start, to);
  }

  function finishDrawing(
    start: { pointerId: number; from: Square; button: number },
    to: Square,
  ) {
    const tool =
      drawingToolRef.current ?? (start.button === 2 ? "arrow" : null);
    if (!tool) return;
    if (tool === "highlight") {
      onDrawRef.current?.("highlight", start.from, null, drawingColorRef.current);
    } else if (start.from !== to) {
      onDrawRef.current?.("arrow", start.from, to, drawingColorRef.current);
    }
  }

  function startTouchDrawing(event: React.TouchEvent<HTMLDivElement>) {
    if (viewOnly || !drawingToolRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    if ("PointerEvent" in window || pointerStart.current) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const from = squareAt(touch.clientX, touch.clientY);
    if (from) pointerStart.current = { pointerId: -1, from, button: 0 };
  }

  function stopTouchDrawingEvent(event: React.TouchEvent<HTMLDivElement>) {
    if (viewOnly || !drawingToolRef.current) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function endTouchDrawing(event: React.TouchEvent<HTMLDivElement>) {
    if (viewOnly || !drawingToolRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    if ("PointerEvent" in window) return;
    const start = pointerStart.current;
    const touch = event.changedTouches[0];
    pointerStart.current = null;
    if (!start || !touch) return;
    const to = squareAt(touch.clientX, touch.clientY);
    if (to) finishDrawing(start, to);
  }

  useEffect(() => {
    return () => {
      ground.current?.destroy();
      ground.current = null;
    };
  }, []);

  return (
    <div className="chess-board-frame">
      <div className="chess-board-position">
        <div
          ref={boardElement}
          className="chess-board cg-wrap"
          role={viewOnly ? "img" : "group"}
          aria-label={`Chess position, ${orientation} side at the bottom`}
          onContextMenu={(event) => {
            if (!viewOnly) event.preventDefault();
          }}
          onPointerDownCapture={(event) => startDrawing(event, event.pointerId)}
          onPointerMoveCapture={stopDrawingEvent}
          onPointerUpCapture={(event) => endDrawing(event, event.pointerId)}
          onPointerCancel={() => {
            pointerStart.current = null;
          }}
          onMouseDownCapture={(event) => startDrawing(event, -1)}
          onMouseMoveCapture={stopDrawingEvent}
          onMouseUpCapture={(event) => endDrawing(event, -1)}
          onTouchStartCapture={startTouchDrawing}
          onTouchMoveCapture={stopTouchDrawingEvent}
          onTouchEndCapture={endTouchDrawing}
        />
        {showMoveAnnotations && moveAnnotation && annotationSquare && (() => {
          const file = annotationSquare.charCodeAt(0) - 97;
          const rank = Number(annotationSquare[1]);
          const column = orientation === "white" ? file : 7 - file;
          const row = orientation === "white" ? 8 - rank : rank - 1;
          const colorTokens = MOVE_QUALITY_COLOR_TOKENS[moveAnnotation];

          return (
            <span
              aria-hidden="true"
              className="chess-move-annotation"
              style={{
                left: `${(column + 1) * 12.5}%`,
                top: `${row * 12.5}%`,
                backgroundColor: `var(--${colorTokens.background})`,
                color: `var(--${colorTokens.text})`,
              }}
            >
              {moveAnnotation}
            </span>
          );
        })()}
      </div>
    </div>
  );
}
