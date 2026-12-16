"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  ReactNode,
} from "react";
import { Chess } from "chess.js";
import type { Square } from "chess.js";
import {
  Chessboard,
  type ChessboardOptions,
  type BoardOrientation,
  type BoardShape,
} from "@/src/lib/board/board";
import {
  BOARD_BRUSH_COLORS,
  getBrushColor,
  getCheckedSquare,
  getLegalDestinations,
  getSquareAtPoint,
  getSquareCenter,
  isLightSquare,
  toggleBoardShape,
} from "@/src/lib/board/board-logic";
import { meridaPieces } from "@/src/lib/board/pieces";
import {
  MOVE_QUALITY_ANNOTATIONS,
  MOVE_QUALITY_COLOR_TOKENS,
  POSITION_ANNOTATIONS,
  getMoveQualitySymbol,
  nagToSymbol,
  type MoveQualitySymbol,
} from "@/src/lib/chess/annotations";

const EMPTY_SHAPES: BoardShape[] = [];
const BRUSH_COLORS = BOARD_BRUSH_COLORS;
const BRUSH_NAMES = Object.keys(BRUSH_COLORS) as (keyof typeof BRUSH_COLORS)[];
const SYMBOL_ANNOTATIONS = [
  ...MOVE_QUALITY_ANNOTATIONS,
  ...POSITION_ANNOTATIONS,
];
const MOVE_QUALITY_NAGS = new Set<number>(
  MOVE_QUALITY_ANNOTATIONS.map(({ nag }) => nag),
);
const POSITION_NAGS = new Set<number>(POSITION_ANNOTATIONS.map(({ nag }) => nag));

type DrawingMode = "save" | "temporary" | "off";
type TouchDrawingTool = "arrow" | "highlight" | null;
type TemporaryNagSelection = { positionKey: string; nags: number[] } | null;

export interface ChessBoardProps {
  fen: string;
  orientation?: BoardOrientation;
  lastMove?: [Square, Square] | null;
  annotationSquare?: Square | null;
  moveAnnotation?: MoveQualitySymbol | null;
  showMoveAnnotations?: boolean;
  showCoordinates?: boolean;
  shapes?: BoardShape[];
  drawing?: DrawingMode;
  positionKey?: string;
  symbolsHostId: string;
  showSymbols?: boolean;
  viewOnly?: boolean;
  legalDests?: Map<Square, Square[]>;
  onMove?: (from: Square, to: Square) => boolean | void;
  moveNags?: number[];
  onShapesChange?: (shapes: BoardShape[]) => void;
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
  const drawingGesture = useRef<
    { orig: Square; brush: keyof typeof BRUSH_COLORS } | null
  >(null);
  const activePositionKey = positionKey ?? fen;
  const [selectedSquareState, setSelectedSquareState] = useState<{
    positionKey: string;
    square: Square | null;
  }>({ positionKey: activePositionKey, square: null });
  const [temporaryShapeState, setTemporaryShapeState] = useState<{
    positionKey: string;
    shapes: BoardShape[];
  }>({ positionKey: activePositionKey, shapes: [] });
  const [temporaryNags, setTemporaryNags] = useState<TemporaryNagSelection>(null);
  const [symbolMenuState, setSymbolMenuState] = useState({
    positionKey: activePositionKey,
    open: false,
  });
  const [touchToolsOpen, setTouchToolsOpen] = useState(false);
  const [touchDrawingTool, setTouchDrawingTool] =
    useState<TouchDrawingTool>(null);
  const [touchBrush, setTouchBrush] =
    useState<keyof typeof BRUSH_COLORS>("green");
  const [touchArrowState, setTouchArrowState] = useState<{
    positionKey: string;
    square: Square | null;
  }>({ positionKey: activePositionKey, square: null });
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

  const selectedSquare = selectedSquareState.positionKey === activePositionKey
    ? selectedSquareState.square
    : null;
  const temporaryShapes = temporaryShapeState.positionKey === activePositionKey
    ? temporaryShapeState.shapes
    : [];
  const symbolsOpen = symbolMenuState.positionKey === activePositionKey
    ? symbolMenuState.open
    : false;
  const touchArrowStart = touchArrowState.positionKey === activePositionKey
    ? touchArrowState.square
    : null;
  const setSelectedSquare = useCallback(
    (square: Square | null) =>
      setSelectedSquareState({ positionKey: activePositionKey, square }),
    [activePositionKey],
  );
  const setTemporaryShapes = useCallback(
    (nextShapes: BoardShape[]) =>
      setTemporaryShapeState({ positionKey: activePositionKey, shapes: nextShapes }),
    [activePositionKey],
  );
  const setTouchArrowStart = useCallback(
    (square: Square | null) =>
      setTouchArrowState({ positionKey: activePositionKey, square }),
    [activePositionKey],
  );
  const drawingOwner = symbolsHostId === "student-live-board-symbols"
    ? "student"
    : "coach";
  const ownedInputShapes = useMemo(
    () => shapes.map((shape) => ({ ...shape, by: shape.by ?? drawingOwner })),
    [drawingOwner, shapes],
  );
  const editableShapes = drawing === "save" ? ownedInputShapes : temporaryShapes;
  const visibleShapes = drawing === "temporary"
    ? [...shapes, ...temporaryShapes]
    : shapes;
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
  const availableDestinations = useMemo(
    () => legalDests ?? getLegalDestinations(fen),
    [fen, legalDests],
  );
  const occupiedSquares = useMemo(() => {
    const occupied = new Set<Square>();
    for (const row of new Chess(fen).board()) {
      for (const piece of row) {
        if (piece) occupied.add(piece.square);
      }
    }
    return occupied;
  }, [fen]);
  const checkedSquare = useMemo(() => getCheckedSquare(fen), [fen]);
  const touchDestinations = useMemo(
    () => new Set(selectedSquare ? availableDestinations.get(selectedSquare) ?? [] : []),
    [availableDestinations, selectedSquare],
  );
  const activeMove = useRef(onMove);
  const activeDrawing = useRef(drawing);
  const activeOrientation = useRef(orientation);
  const activeAddShape = useRef<(shape: BoardShape) => void>(() => {});

  const addShape = useCallback(
    (shape: BoardShape) => {
      if (drawing === "off") return;
      const nextShapes = toggleBoardShape(editableShapes, shape);
      if (drawing === "save") {
        onShapesChange?.(nextShapes);
      } else {
        setTemporaryShapes(nextShapes);
      }
    },
    [drawing, editableShapes, onShapesChange, setTemporaryShapes],
  );
  useEffect(() => {
    activeMove.current = onMove;
    activeDrawing.current = drawing;
    activeOrientation.current = orientation;
    activeAddShape.current = addShape;
  }, [addShape, drawing, onMove, orientation]);

  useEffect(() => {
    const finishDrawing = (event: MouseEvent) => {
      const start = drawingGesture.current;
      if (!start) return;
      drawingGesture.current = null;
      const board = boardElement.current;
      if (!board || activeDrawing.current === "off") return;
      const rect = board.getBoundingClientRect();
      const dest = getSquareAtPoint(
        event.clientX,
        event.clientY,
        rect,
        activeOrientation.current,
      );
      if (!dest) return;
      activeAddShape.current({
        orig: start.orig,
        ...(dest !== start.orig ? { dest } : {}),
        brush: start.brush,
        by: drawingOwner,
      });
    };

    window.addEventListener("mouseup", finishDrawing);
    return () => window.removeEventListener("mouseup", finishDrawing);
  }, [drawingOwner]);

  function rememberDrawingStart(event: ReactMouseEvent<HTMLDivElement>) {
    if (
      event.button === 0 &&
      !event.shiftKey &&
      drawing === "save" &&
      editableShapes.length > 0
    ) {
      onShapesChange?.([]);
    }

    const drawingGestureActive =
      event.button === 2 || (event.button === 0 && event.shiftKey);
    if (!drawingGestureActive || drawing === "off") return;

    const board = boardElement.current;
    if (!board) return;
    const orig = getSquareAtPoint(
      event.clientX,
      event.clientY,
      board.getBoundingClientRect(),
      orientation,
    );
    if (!orig) return;

    event.preventDefault();
    event.stopPropagation();
    drawingGesture.current = {
      orig,
      brush: getBrushColor(event),
    };
  }

  const movePiece = useCallback(
    (from: Square, to: Square): boolean => {
      if (viewOnly || !availableDestinations.get(from)?.includes(to)) {
        return false;
      }
      setSelectedSquare(null);
      setTouchArrowStart(null);
      if (drawing === "temporary") setTemporaryShapes([]);
      return activeMove.current?.(from, to) !== false;
    },
    [
      availableDestinations,
      drawing,
      setSelectedSquare,
      setTemporaryShapes,
      setTouchArrowStart,
      viewOnly,
    ],
  );

  const handleSquareClick = useCallback(({
    piece,
    square,
  }: {
    piece: { pieceType: string } | null;
    square: string;
  }) => {
    const target = square as Square;

    if (touchDrawingTool && drawing !== "off") {
      if (touchDrawingTool === "highlight") {
        addShape({ orig: target, brush: touchBrush, by: drawingOwner });
        return;
      }
      if (!touchArrowStart) {
        setTouchArrowStart(target);
        return;
      }
      addShape({
        orig: touchArrowStart,
        ...(target !== touchArrowStart ? { dest: target } : {}),
        brush: touchBrush,
        by: drawingOwner,
      });
      setTouchArrowStart(null);
      return;
    }

    if (drawing === "temporary" && !piece) setTemporaryShapes([]);
    if (viewOnly) return;

    if (selectedSquare && availableDestinations.get(selectedSquare)?.includes(target)) {
      movePiece(selectedSquare, target);
      return;
    }

    const turn = fen.split(" ")[1] === "b" ? "b" : "w";
    if (piece?.pieceType[0] === turn) {
      setSelectedSquare(selectedSquare === target ? null : target);
    } else {
      setSelectedSquare(null);
    }
  }, [
    addShape,
    availableDestinations,
    drawing,
    drawingOwner,
    fen,
    movePiece,
    selectedSquare,
    setSelectedSquare,
    setTemporaryShapes,
    setTouchArrowStart,
    touchArrowStart,
    touchBrush,
    touchDrawingTool,
    viewOnly,
  ]);

  function toggleSymbol(nag: number) {
    if (onToggleSymbol) {
      onToggleSymbol(nag);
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

  const squareStyles = useMemo<Record<string, CSSProperties>>(() => {
    const styles: Record<string, CSSProperties> = {};
    const lastMoveSquares = new Set(lastMove ?? []);
    for (let rank = 1; rank <= 8; rank += 1) {
      for (const file of "abcdefgh") {
        const square = `${file}${rank}` as Square;
        const layers: string[] = [];
        if (lastMoveSquares.has(square)) {
          layers.push(
            "linear-gradient(rgba(155, 199, 0, .41), rgba(155, 199, 0, .41))",
          );
        }
        if (checkedSquare === square) {
          layers.push(
            "radial-gradient(circle, rgba(255, 0, 0, .66) 15%, rgba(255, 0, 0, .36) 100%)",
          );
        }
        if (selectedSquare === square) {
          layers.push(
            "linear-gradient(rgba(255, 230, 100, .48), rgba(255, 230, 100, .48))",
          );
        }
        if (touchArrowStart === square && touchDrawingTool === "arrow") {
          layers.push(
            "linear-gradient(rgba(123, 151, 242, .56), rgba(123, 151, 242, .56))",
          );
        }
        if (touchDestinations.has(square)) {
          layers.push(
            occupiedSquares.has(square)
              ? "radial-gradient(circle, transparent 0 54%, rgba(20, 23, 28, .5) 56% 69%, transparent 71%)"
              : "radial-gradient(circle, rgba(20, 23, 28, .34) 0 15%, transparent 16%)",
          );
        }
        if (layers.length) styles[square] = { backgroundImage: layers.join(", ") };
      }
    }
    return styles;
  }, [
    checkedSquare,
    lastMove,
    occupiedSquares,
    selectedSquare,
    touchArrowStart,
    touchDestinations,
    touchDrawingTool,
  ]);

  const boardId = `owned-chessboard-${useId().replace(/:/g, "")}`;
  const options = useMemo<ChessboardOptions>(
    () => ({
      id: boardId,
      position: fen,
      boardOrientation: orientation,
      pieces: meridaPieces,
      boardStyle: {
        width: "100%",
        height: "100%",
        borderRadius: "14px",
        overflow: "hidden",
      },
      lightSquareStyle: { backgroundColor: "#dee3e6" },
      darkSquareStyle: { backgroundColor: "#8ca2ad" },
      showNotation: false,
      allowDragging: !viewOnly && !touchDrawingTool,
      canDragPiece: ({ square }) =>
        !viewOnly &&
        !touchDrawingTool &&
        Boolean(square && availableDestinations.get(square as Square)?.length),
      onPieceDrop: ({ sourceSquare, targetSquare }) =>
        targetSquare
          ? movePiece(sourceSquare as Square, targetSquare as Square)
          : false,
      onSquareClick: handleSquareClick,
      squareStyles,
      dropSquareStyle: {
        boxShadow: "inset 0 0 0 4px rgba(21, 120, 27, .7)",
      },
      animationDurationInMs: 180,
      showAnimations: true,
      allowDrawingArrows: false,
    }),
    [
      availableDestinations,
      boardId,
      fen,
      handleSquareClick,
      movePiece,
      orientation,
      squareStyles,
      touchDrawingTool,
      viewOnly,
    ],
  );

  const symbolControls = (
    <div className="chess-board-symbol-tools">
      <button
        type="button"
        aria-expanded={symbolsOpen}
        aria-label="Symbols for current move"
        disabled={!annotationSquare}
        onClick={() =>
          setSymbolMenuState({
            positionKey: activePositionKey,
            open: !symbolsOpen,
          })
        }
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

  const fileCoordinates: ReactNode[] = [];
  const rankCoordinates: ReactNode[] = [];
  if (showCoordinates) {
    for (let column = 0; column < 8; column += 1) {
      const file = orientation === "white" ? "abcdefgh"[column] : "abcdefgh"[7 - column];
      const rank = orientation === "white" ? 1 : 8;
      const square = `${file}${rank}` as Square;
      fileCoordinates.push(
        <span
          key={file}
          className="chess-board-file-coordinate"
          style={{
            gridColumnStart: column + 1,
            gridRowStart: 8,
            color: isLightSquare(square) ? "#8ca2ad" : "#dee3e6",
          }}
        >
          {file}
        </span>,
      );
    }
    for (let row = 0; row < 8; row += 1) {
      const rank = orientation === "white" ? 8 - row : row + 1;
      const file = orientation === "white" ? "h" : "a";
      const square = `${file}${rank}` as Square;
      rankCoordinates.push(
        <span
          key={rank}
          className="chess-board-rank-coordinate"
          style={{
            gridColumnStart: 8,
            gridRowStart: row + 1,
            color: isLightSquare(square) ? "#8ca2ad" : "#dee3e6",
          }}
        >
          {rank}
        </span>,
      );
    }
  }

  return (
    <>
      <div className="chess-board-frame">
        <div className="chess-board-position">
          <div
            ref={boardElement}
            className="chess-board"
            role={viewOnly && drawing === "off" ? "img" : "group"}
            aria-label={`Chess position, ${orientation} side at the bottom`}
            onContextMenu={(event) => event.preventDefault()}
            onMouseDownCapture={rememberDrawingStart}
          >
            <Chessboard options={options} />
          </div>
          {visibleShapes.length > 0 && (
            <svg
              className="chess-board-shapes"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                {visibleShapes.map((shape, index) => (
                  <marker
                    key={`arrowhead-${shape.orig}-${shape.dest ?? "circle"}-${index}`}
                    id={`${boardId}-arrowhead-${index}`}
                    markerWidth="2.8"
                    markerHeight="2.8"
                    refX="2.4"
                    refY="1.4"
                    orient="auto"
                    markerUnits="userSpaceOnUse"
                    viewBox="0 0 2.8 2.8"
                  >
                    <path
                      d="M 0 0 L 2.8 1.4 L 0 2.8 z"
                      fill={BRUSH_COLORS[shape.brush as keyof typeof BRUSH_COLORS] ?? BRUSH_COLORS.green}
                    />
                  </marker>
                ))}
              </defs>
              {visibleShapes.map((shape, index) => {
                const color = BRUSH_COLORS[
                  shape.brush as keyof typeof BRUSH_COLORS
                ] ?? BRUSH_COLORS.green;
                const start = getSquareCenter(shape.orig, orientation);
                const end = shape.dest
                  ? getSquareCenter(shape.dest, orientation)
                  : null;
                return end && shape.dest !== shape.orig ? (
                  <line
                    key={`${shape.orig}-${shape.dest}-${shape.brush}-${shape.by}-${index}`}
                    data-owner={shape.by}
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke={color}
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    opacity=".65"
                    markerEnd={`url(#${boardId}-arrowhead-${index})`}
                  />
                ) : (
                  <circle
                    key={`${shape.orig}-${shape.brush}-${shape.by}-${index}`}
                    data-owner={shape.by}
                    cx={start.x}
                    cy={start.y}
                    r="5.1"
                    fill="none"
                    stroke={color}
                    strokeWidth="1.5"
                    opacity=".72"
                  />
                );
              })}
            </svg>
          )}
          {showCoordinates && (
            <div className="chess-board-coordinates" aria-hidden="true">
              {fileCoordinates}
              {rankCoordinates}
            </div>
          )}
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
        {drawing !== "off" && (
          <div className="chess-board-touch-tools">
            <button
              type="button"
              aria-expanded={touchToolsOpen}
              aria-label="Drawing tools"
              onClick={() => setTouchToolsOpen((open) => !open)}
            >
              Draw
            </button>
            {touchToolsOpen && (
              <div className="chess-board-touch-tools-menu">
                <div role="group" aria-label="Drawing tool">
                  <button
                    type="button"
                    aria-pressed={touchDrawingTool === "arrow"}
                    onClick={() => {
                      setTouchDrawingTool((current) => current === "arrow" ? null : "arrow");
                      setTouchArrowStart(null);
                    }}
                  >
                    Arrow
                  </button>
                  <button
                    type="button"
                    aria-pressed={touchDrawingTool === "highlight"}
                    onClick={() => {
                      setTouchDrawingTool((current) => current === "highlight" ? null : "highlight");
                      setTouchArrowStart(null);
                    }}
                  >
                    Highlight
                  </button>
                </div>
                <div role="group" aria-label="Drawing color">
                  {BRUSH_NAMES.map((brush) => (
                    <button
                      key={brush}
                      type="button"
                      aria-label={`${brush} drawing color`}
                      aria-pressed={touchBrush === brush}
                      onClick={() => setTouchBrush(brush)}
                      style={{ backgroundColor: BRUSH_COLORS[brush] }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {showSymbols && symbolsHost && createPortal(symbolControls, symbolsHost)}
    </>
  );
}
