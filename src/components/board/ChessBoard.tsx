"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { Chessground } from "chessground";
import type { Api } from "chessground/api";
import type { Config } from "chessground/config";
import type { DrawBrushes, DrawShape } from "chessground/draw";
import type { Square } from "chess.js";
import {
  MOVE_QUALITY_ANNOTATIONS,
  MOVE_QUALITY_COLOR_TOKENS,
  POSITION_ANNOTATIONS,
  getMoveQualitySymbol,
  nagToSymbol,
  type MoveQualitySymbol,
} from "@/src/lib/chess/annotations";
import { getClearedShapesAfterClick } from "./annotation-shapes";
import "chessground/assets/chessground.base.css";
import "./chess-board.css";

const EMPTY_SHAPES: DrawShape[] = [];
const ARROW_BRUSHES: DrawBrushes = {
  green: { key: "g", color: "#15781B", opacity: 1, lineWidth: 10 },
  red: { key: "r", color: "#882020", opacity: 1, lineWidth: 10 },
  blue: { key: "b", color: "#003088", opacity: 1, lineWidth: 10 },
  yellow: { key: "y", color: "#e68f00", opacity: 1, lineWidth: 10 },
};
const SYMBOL_ANNOTATIONS = [
  ...MOVE_QUALITY_ANNOTATIONS,
  ...POSITION_ANNOTATIONS,
];
const MOVE_QUALITY_NAGS = new Set<number>(
  MOVE_QUALITY_ANNOTATIONS.map(({ nag }) => nag),
);
const POSITION_NAGS = new Set<number>(
  POSITION_ANNOTATIONS.map(({ nag }) => nag),
);
type DrawingMode = "save" | "temporary" | "off";
type BrushColor = "green" | "red" | "blue" | "yellow";
type TemporaryNagSelection = { positionKey: string; nags: number[] } | null;

export interface ChessBoardProps {
  fen: string;
  orientation?: "white" | "black";
  lastMove?: [Square, Square] | null;
  annotationSquare?: Square | null;
  moveAnnotation?: MoveQualitySymbol | null;
  showMoveAnnotations?: boolean;
  showCoordinates?: boolean;
  shapes?: DrawShape[];
  drawing?: DrawingMode;
  positionKey?: string;
  symbolsHostId: string;
  showSymbols?: boolean;
  viewOnly?: boolean;
  legalDests?: Map<Square, Square[]>;
  onMove?: (from: Square, to: Square) => boolean | void;
  moveNags?: number[];
  onShapesChange?: (shapes: DrawShape[]) => void;
  onToggleSymbol?: (nag: number) => void;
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
  drawing = "off",
  positionKey,
  symbolsHostId,
  showSymbols = false,
  viewOnly = true,
  legalDests,
  onMove,
  moveNags,
  onShapesChange,
  onToggleSymbol,
}: ChessBoardProps) {
  const boardElement = useRef<HTMLDivElement>(null);
  const boardPosition = useRef<HTMLDivElement>(null);
  const ground = useRef<Api | null>(null);
  const fenRef = useRef(fen);
  const onMoveRef = useRef(onMove);
  const onShapesChangeRef = useRef(onShapesChange);
  const onToggleSymbolRef = useRef(onToggleSymbol);
  const drawingRef = useRef(drawing);
  const userShapesRef = useRef<DrawShape[]>(EMPTY_SHAPES);
  const positionKeyRef = useRef(positionKey ?? fen);
  const drawingBrushRef = useRef<{ from: Square; brush: BrushColor } | null>(null);
  const drawingGestureRef = useRef(false);
  const [temporaryShapes, setTemporaryShapes] = useState<DrawShape[]>([]);
  const [temporaryNags, setTemporaryNags] = useState<TemporaryNagSelection>(null);
  const [symbolsOpen, setSymbolsOpen] = useState(false);
  const subscribeToSymbolsHost = useCallback(() => () => {}, []);
  const getSymbolsHostSnapshot = useCallback(
    () => document.getElementById(symbolsHostId),
    [symbolsHostId],
  );
  const getSymbolsHostServerSnapshot = useCallback(() => null, []);
  const symbolsHost = useSyncExternalStore(
    subscribeToSymbolsHost,
    getSymbolsHostSnapshot,
    getSymbolsHostServerSnapshot,
  );
  const userShapes = drawing === "save" ? shapes : drawing === "temporary" ? temporaryShapes : EMPTY_SHAPES;
  const activePositionKey = positionKey ?? fen;
  const selectedTemporaryNags =
    temporaryNags?.positionKey === activePositionKey ? temporaryNags.nags : null;
  const currentNags = onToggleSymbol
    ? moveNags ?? []
    : selectedTemporaryNags ?? moveNags ?? [];
  const visibleMoveAnnotation =
    getMoveQualitySymbol(currentNags) ??
    (moveNags === undefined ? moveAnnotation : null);
  const visibleMoveSymbols = currentNags.length
    ? currentNags.map(nagToSymbol)
    : moveNags === undefined && moveAnnotation
      ? [moveAnnotation]
      : [];

  useEffect(() => {
    fenRef.current = fen;
    onMoveRef.current = onMove;
    onShapesChangeRef.current = onShapesChange;
    onToggleSymbolRef.current = onToggleSymbol;
    drawingRef.current = drawing;
    userShapesRef.current = userShapes;
  }, [fen, onMove, onShapesChange, onToggleSymbol, drawing, userShapes]);

  useEffect(() => {
    const nextPositionKey = activePositionKey;
    if (positionKeyRef.current !== nextPositionKey) {
      positionKeyRef.current = nextPositionKey;
      setTemporaryShapes([]);
      setTemporaryNags(null);
      setSymbolsOpen(false);
    }
  }, [activePositionKey]);

  useEffect(() => {
    if (!boardElement.current) return;
    const turnColor = fen.split(" ")[1] === "b" ? "black" : "white";
    const boardViewOnly = viewOnly && drawing === "off";
    const autoShapes = drawing === "temporary" || drawing === "off" ? shapes : EMPTY_SHAPES;
    const config: Config = {
      fen,
      orientation,
      turnColor,
      lastMove: lastMove ?? undefined,
      viewOnly: boardViewOnly,
      disableContextMenu: true,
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
        enabled: drawing !== "off",
        visible: true,
        eraseOnClick: drawing === "temporary",
        shapes: userShapes,
        autoShapes,
        brushes: ARROW_BRUSHES,
        onChange: (nextShapes) => {
          if (drawingRef.current === "save" && !drawingGestureRef.current) {
            ground.current?.set({
              fen: fenRef.current,
              drawable: { shapes: userShapesRef.current },
            });
            return;
          }
          let updatedShapes = nextShapes;
          const pendingBrush = drawingBrushRef.current;
          if (pendingBrush) {
            const addedShapeIndex = nextShapes.findIndex(
              (shape) =>
                shape.orig === pendingBrush.from &&
                !userShapesRef.current.some(
                  (current) =>
                    current.orig === shape.orig &&
                    current.dest === shape.dest &&
                    current.brush === shape.brush,
                ),
            );
            if (addedShapeIndex >= 0) {
              updatedShapes = nextShapes.map((shape, index) =>
                index === addedShapeIndex
                  ? { ...shape, brush: pendingBrush.brush }
                  : shape,
              );
            }
            drawingBrushRef.current = null;
          }
          userShapesRef.current = updatedShapes;
          if (drawingRef.current === "save") {
            onShapesChangeRef.current?.(updatedShapes);
          } else if (drawingRef.current === "temporary") {
            setTemporaryShapes(updatedShapes);
          }
        },
      },
    };
    if (ground.current) {
      ground.current.set(config);
    } else {
      ground.current = Chessground(boardElement.current, config);
    }
  }, [fen, orientation, lastMove, shapes, viewOnly, legalDests, showCoordinates, drawing, userShapes, temporaryShapes]);

  useEffect(() => {
    const element = boardPosition.current;
    if (!element) return;

    const observer = new ResizeObserver(() => ground.current?.redrawAll());
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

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

  function rememberShiftDraw(event: React.MouseEvent<HTMLDivElement>) {
    drawingBrushRef.current = null;
    drawingGestureRef.current = event.button === 2 || event.shiftKey;
    if (drawing === "save") {
      const clearedShapes = getClearedShapesAfterClick(
        userShapesRef.current,
        event.button,
        event.shiftKey,
      );
      if (clearedShapes) {
        userShapesRef.current = clearedShapes;
        ground.current?.set({ drawable: { shapes: clearedShapes } });
        onShapesChangeRef.current?.(clearedShapes);
      }
    }
    if (drawing === "off" || event.button !== 0 || !event.shiftKey) return;
    const from = squareAt(event.clientX, event.clientY);
    if (!from) return;

    const modifierA = event.shiftKey || event.ctrlKey;
    const modifierB = event.altKey || event.metaKey;
    const brush: BrushColor =
      modifierA && modifierB
        ? "yellow"
        : modifierA
          ? "red"
          : modifierB
            ? "blue"
            : "green";
    drawingBrushRef.current = { from, brush };
  }

  function toggleSymbol(nag: number) {
    if (onToggleSymbolRef.current) {
      onToggleSymbolRef.current(nag);
      return;
    }
    const group = MOVE_QUALITY_NAGS.has(nag) ? MOVE_QUALITY_NAGS : POSITION_NAGS;
    setTemporaryNags((current) => {
      const selectedNags =
        current?.positionKey === activePositionKey
          ? current.nags
          : moveNags ?? [];
      const selected = selectedNags.includes(nag);
      const remaining = selectedNags.filter((value) => !group.has(value));
      return {
        positionKey: activePositionKey,
        nags: selected ? remaining : [...remaining, nag],
      };
    });
  }

  useEffect(() => {
    return () => {
      ground.current?.destroy();
      ground.current = null;
    };
  }, []);

  const symbolControls = (
    <div className="chess-board-symbol-tools">
      <button
        type="button"
        aria-expanded={symbolsOpen}
        aria-label="Symbols for current move"
        disabled={!annotationSquare}
        onClick={() => setSymbolsOpen((open) => !open)}
        className="min-h-11 rounded-lg border border-border bg-panel px-3 text-sm font-medium text-text outline-none hover:bg-panel-2 focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
      >
        Symbols
      </button>
      {symbolsOpen && (
        <div
          role="group"
          aria-label="Move symbols"
          className="chess-board-symbol-menu grid grid-cols-4 gap-1 rounded-xl border border-border bg-panel p-2 shadow-xl"
        >
          {SYMBOL_ANNOTATIONS.map(({ symbol, nag }) => (
            <button
              key={nag}
              type="button"
              aria-label={`Toggle ${symbol} annotation`}
              aria-pressed={currentNags.includes(nag)}
              onClick={() => toggleSymbol(nag)}
              className="min-h-11 min-w-11 rounded-lg bg-panel-2 px-2 font-sans text-sm font-medium text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
            >
              {symbol}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="chess-board-frame">
        <div ref={boardPosition} className="chess-board-position">
          <div
            ref={boardElement}
            className="chess-board cg-wrap"
            role={viewOnly && drawing === "off" ? "img" : "group"}
            aria-label={`Chess position, ${orientation} side at the bottom`}
            onContextMenu={(event) => event.preventDefault()}
            onMouseDownCapture={rememberShiftDraw}
          />
          {showMoveAnnotations && visibleMoveSymbols.length > 0 && annotationSquare && (() => {
            const file = annotationSquare.charCodeAt(0) - 97;
            const rank = Number(annotationSquare[1]);
            const column = orientation === "white" ? file : 7 - file;
            const row = orientation === "white" ? 8 - rank : rank - 1;
            const colorTokens = visibleMoveAnnotation
              ? MOVE_QUALITY_COLOR_TOKENS[visibleMoveAnnotation]
              : null;

            return (
              <span
                aria-hidden="true"
                className="chess-move-annotation"
                style={{
                  left: `${(column + 1) * 12.5}%`,
                  top: `${row * 12.5}%`,
                  backgroundColor: colorTokens
                    ? `var(--${colorTokens.background})`
                    : "var(--panel-2)",
                  color: colorTokens ? `var(--${colorTokens.text})` : "var(--text)",
                }}
              >
                {visibleMoveSymbols.map((symbol, index) => (
                  <span key={`${symbol}-${index}`}>{symbol}</span>
                ))}
              </span>
            );
          })()}
        </div>
      </div>
      {showSymbols && symbolsHost && createPortal(symbolControls, symbolsHost)}
    </>
  );
}
