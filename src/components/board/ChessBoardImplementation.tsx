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
  DragEvent,
  ReactNode,
} from "react";
import { Chess } from "chess.js";
import type { PieceSymbol, Square } from "chess.js";
import {
  Chessboard,
  defaultPieces,
  defaultArrowOptions,
  type Arrow,
  type ChessboardOptions,
  type BoardOrientation,
  type BoardShape,
  type PositionDataType,
} from "@/src/lib/board/board";
import {
  BOARD_BRUSH_COLORS,
  getBoardArrows,
  getBrushColor,
  getCheckedSquare,
  getLegalDestinations,
  getPromotionChoices,
  getSquareAtPoint,
  getVisibleBoardShapes,
  isLightSquare,
  toggleBoardShape,
} from "@/src/lib/board/board-logic";
import { getClearedShapesAfterClick } from "@/src/components/board/annotation-shapes";
import { parsePalettePieceCode, type PositionPiece } from "@/src/lib/chess/position";
import Dialog from "@/src/components/ui/Dialog";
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
const DRAWING_ARROW_OPTIONS = {
  ...defaultArrowOptions,
  color: BRUSH_COLORS.green,
  colors: {
    ...defaultArrowOptions.colors,
    default: BRUSH_COLORS.green,
    shift: BRUSH_COLORS.red,
    ctrl: BRUSH_COLORS.red,
    alt: BRUSH_COLORS.blue,
    meta: BRUSH_COLORS.blue,
  },
};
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
type PendingPromotion = {
  from: Square;
  to: Square;
  choices: PieceSymbol[];
  color: "w" | "b";
  fen: string;
} | null;

const PROMOTION_LABELS: Record<PieceSymbol, string> = {
  q: "Queen",
  r: "Rook",
  b: "Bishop",
  n: "Knight",
  p: "Pawn",
  k: "King",
};

export interface BoardAnnotationVisibility {
  hidden: boolean;
  visibleShapes: BoardShape[] | null;
}

export interface ChessBoardProps {
  fen: string;
  orientation?: BoardOrientation;
  lastMove?: [Square, Square] | null;
  bestMove?: { from: Square; to: Square } | null;
  annotationSquare?: Square | null;
  moveAnnotation?: MoveQualitySymbol | null;
  showMoveAnnotations?: boolean;
  showCoordinates?: boolean;
  shapes?: BoardShape[];
  drawing?: DrawingMode;
  positionKey?: string;
  symbolsHostId: string;
  showSymbols?: boolean;
  annotationVisibility?: BoardAnnotationVisibility;
  viewOnly?: boolean;
  editMode?: boolean;
  editablePosition?: PositionDataType;
  onEditSquareClick?: (square: Square, pieceType: string | null) => void;
  onEditPieceDrop?: (from: Square, to: Square) => boolean;
  onEditRemovePiece?: (square: Square) => boolean;
  onPalettePieceDrop?: (square: Square, piece: PositionPiece) => void;
  legalDests?: Map<Square, Square[]>;
  onMove?: (from: Square, to: Square, promotion?: PieceSymbol) => boolean | void;
  moveNags?: number[];
  onShapesChange?: (shapes: BoardShape[]) => void;
  onAnnotationVisibilityChange?: (visibility: BoardAnnotationVisibility) => void;
  onToggleSymbol?: (nag: number) => void;
}

export default function ChessBoard({
  fen,
  orientation = "white",
  lastMove,
  bestMove,
  annotationSquare,
  moveAnnotation,
  showMoveAnnotations = true,
  showCoordinates = true,
  shapes = EMPTY_SHAPES,
  drawing = "off",
  positionKey,
  symbolsHostId,
  showSymbols = false,
  annotationVisibility,
  viewOnly = true,
  editMode = false,
  editablePosition,
  onEditSquareClick,
  onEditPieceDrop,
  onEditRemovePiece,
  onPalettePieceDrop,
  legalDests,
  onMove,
  moveNags,
  onShapesChange,
  onAnnotationVisibilityChange,
  onToggleSymbol,
}: ChessBoardProps) {
  const activePositionKey = positionKey ?? fen;
  const [annotationVisibilityState, setAnnotationVisibilityState] = useState({
    positionKey: activePositionKey,
    hidden: annotationVisibility?.hidden ?? false,
    visibleShapes: annotationVisibility?.visibleShapes ?? null,
    externalVisibility: annotationVisibility,
  });
  if (
    annotationVisibilityState.positionKey !== activePositionKey ||
    annotationVisibilityState.externalVisibility !== annotationVisibility
  ) {
    setAnnotationVisibilityState({
      positionKey: activePositionKey,
      hidden: annotationVisibility?.hidden ?? false,
      visibleShapes: annotationVisibility?.visibleShapes ?? null,
      externalVisibility: annotationVisibility,
    });
  }
  const nativeArrowState = useRef<{
    positionKey: string;
    arrows: Arrow[];
  }>({ positionKey: activePositionKey, arrows: [] });
  const pendingArrowBrush = useRef<keyof typeof BRUSH_COLORS | null>(null);
  const suppressNextSquareClick = useRef(false);
  const drawingStartSquare = useRef<Square | null>(null);
  const [boardGeneration, setBoardGeneration] = useState(0);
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
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion>(null);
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
  const activePendingPromotion = pendingPromotion?.fen === fen
    ? pendingPromotion
    : null;
  const annotationsHidden =
    annotationVisibilityState.positionKey === activePositionKey &&
    annotationVisibilityState.hidden;
  const visibleShapeOverride =
    annotationVisibilityState.positionKey === activePositionKey
      ? annotationVisibilityState.visibleShapes
      : null;
  const temporaryShapes = useMemo(
    () => temporaryShapeState.positionKey === activePositionKey
      ? temporaryShapeState.shapes
      : [],
    [activePositionKey, temporaryShapeState],
  );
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
  const setAnnotationsHidden = useCallback(
    (hidden: boolean) => {
      const nextVisibility = {
        positionKey: activePositionKey,
        hidden,
        visibleShapes: null,
        externalVisibility: annotationVisibility,
      };
      setAnnotationVisibilityState(nextVisibility);
      onAnnotationVisibilityChange?.({ hidden, visibleShapes: null });
    },
    [activePositionKey, annotationVisibility, onAnnotationVisibilityChange],
  );
  const drawingOwner: "coach" | "student" = symbolsHostId === "student-live-board-symbols"
    ? "student"
    : "coach";
  const ownedInputShapes = useMemo(
    () => shapes.map((shape) => ({ ...shape, by: shape.by ?? drawingOwner })),
    [drawingOwner, shapes],
  );
  const editableShapes = drawing === "save" ? ownedInputShapes : temporaryShapes;
  const visibleShapes = useMemo(
    () => getVisibleBoardShapes(
      drawing === "save" ? ownedInputShapes : shapes,
      temporaryShapes,
      drawing,
      annotationsHidden,
      visibleShapeOverride,
    ),
    [
      annotationsHidden,
      drawing,
      ownedInputShapes,
      shapes,
      temporaryShapes,
      visibleShapeOverride,
    ],
  );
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
    () => editMode ? new Map<Square, Square[]>() : legalDests ?? getLegalDestinations(fen),
    [editMode, fen, legalDests],
  );
  const occupiedSquares = useMemo(() => {
    if (editMode) return new Set(Object.keys(editablePosition ?? {}) as Square[]);
    const occupied = new Set<Square>();
    for (const row of new Chess(fen).board()) {
      for (const piece of row) {
        if (piece) occupied.add(piece.square);
      }
    }
    return occupied;
  }, [editMode, editablePosition, fen]);
  const checkedSquare = useMemo(
    () => editMode ? null : getCheckedSquare(fen),
    [editMode, fen],
  );
  const touchDestinations = useMemo(
    () => new Set(selectedSquare ? availableDestinations.get(selectedSquare) ?? [] : []),
    [availableDestinations, selectedSquare],
  );
  const activeMove = useRef(onMove);
  const activeAddShape = useRef<(shape: BoardShape) => void>(() => {});

  const addShape = useCallback(
    (shape: BoardShape) => {
      if (drawing === "off") return;
      const nextShapes = toggleBoardShape(editableShapes, shape);
      const shapeAdded = nextShapes.length > editableShapes.length;
      const visibility = annotationVisibilityState.positionKey === activePositionKey
        ? annotationVisibilityState
        : {
            positionKey: activePositionKey,
            hidden: annotationVisibility?.hidden ?? false,
            visibleShapes: annotationVisibility?.visibleShapes ?? null,
            externalVisibility: annotationVisibility,
          };
      if (visibility.hidden || visibility.visibleShapes !== null) {
        const visibleShapes = visibility.visibleShapes ?? [];
        const nextVisibility = {
          ...visibility,
          visibleShapes: shapeAdded
            ? toggleBoardShape(visibleShapes, shape)
            : visibleShapes.filter((visibleShape) =>
                visibleShape.orig !== shape.orig ||
                (visibleShape.dest ?? null) !== (shape.dest ?? null) ||
                (visibleShape.brush ?? "green") !== (shape.brush ?? "green"),
              ),
        };
        setAnnotationVisibilityState(nextVisibility);
        onAnnotationVisibilityChange?.({
          hidden: nextVisibility.hidden,
          visibleShapes: nextVisibility.visibleShapes,
        });
      }
      if (drawing === "save") {
        onShapesChange?.(nextShapes);
      } else {
        setTemporaryShapes(nextShapes);
      }
    },
    [
      activePositionKey,
      drawing,
      editableShapes,
      annotationVisibility,
      annotationVisibilityState,
      onAnnotationVisibilityChange,
      onShapesChange,
      setTemporaryShapes,
    ],
  );
  useEffect(() => {
    activeMove.current = onMove;
    activeAddShape.current = addShape;
  }, [addShape, onMove]);

  const handleArrowsChange = useCallback(
    ({ arrows: nextArrows }: { arrows: Arrow[] }) => {
      const previousArrows =
        nativeArrowState.current.positionKey === activePositionKey
          ? nativeArrowState.current.arrows
          : [];
      const sameArrow = (left: Arrow, right: Arrow) =>
        left.startSquare === right.startSquare &&
        left.endSquare === right.endSquare &&
        left.color === right.color;
      const addedArrows = nextArrows.filter(
        (arrow) => !previousArrows.some((previous) => sameArrow(previous, arrow)),
      );
      const removedArrows = previousArrows.filter(
        (arrow) => !nextArrows.some((next) => sameArrow(arrow, next)),
      );

      if (addedArrows.length === 0 && removedArrows.length === 0) {
        nativeArrowState.current = {
          positionKey: activePositionKey,
          arrows: nextArrows,
        };
        return;
      }

      nativeArrowState.current = { positionKey: activePositionKey, arrows: [] };
      setBoardGeneration((generation) => generation + 1);
      const pendingBrush = pendingArrowBrush.current;
      pendingArrowBrush.current = null;
      for (const arrow of addedArrows) {
        const brush = pendingBrush ?? BRUSH_NAMES.find(
          (name) => BRUSH_COLORS[name] === arrow.color,
        ) ?? "green";
        activeAddShape.current({
          orig: arrow.startSquare as Square,
          dest: arrow.endSquare as Square,
          brush,
          by: drawingOwner,
        });
      }
      for (const arrow of removedArrows) {
        const brush = BRUSH_NAMES.find(
          (name) => BRUSH_COLORS[name] === arrow.color,
        ) ?? "green";
        activeAddShape.current({
          orig: arrow.startSquare as Square,
          dest: arrow.endSquare as Square,
          brush,
          by: drawingOwner,
        });
      }
    },
    [activePositionKey, drawingOwner],
  );

  const handleBoardSquareMouseDown = useCallback<
    NonNullable<ChessboardOptions["onSquareMouseDown"]>
  >(({ square }, event) => {
    const isRightDrawing = event.button === 2;
    const isShiftDrawing = event.button === 0 && event.shiftKey;
    if (drawing === "off" || (!isRightDrawing && !isShiftDrawing)) {
      drawingStartSquare.current = null;
      suppressNextSquareClick.current = false;
      return;
    }
    drawingStartSquare.current = square as Square;
    pendingArrowBrush.current = getBrushColor(event);
    if (isShiftDrawing) {
      suppressNextSquareClick.current = true;
      event.preventDefault();
      event.stopPropagation();
    }
  }, [drawing]);
  const handleBoardSquareMouseUp = useCallback<
    NonNullable<ChessboardOptions["onSquareMouseUp"]>
  >(
    ({ square }, event) => {
      const start = drawingStartSquare.current;
      drawingStartSquare.current = null;
      const isRightDrawing = event.button === 2;
      const isShiftDrawing = event.button === 0 && event.shiftKey;
      if (
        drawing === "off" ||
        (!isRightDrawing && !isShiftDrawing) ||
        !start
      ) {
        return;
      }

      const brush = getBrushColor(event);
      pendingArrowBrush.current = brush;
      const shape: BoardShape = {
        orig: start,
        ...(start !== square ? { dest: square as Square } : {}),
        brush,
        by: drawingOwner,
      };

      if (isShiftDrawing || start === square) {
        activeAddShape.current(shape);
        return;
      }

      const existingShape = visibleShapes.find(
        (shape) => shape.orig === start && shape.dest === square,
      );
      if (existingShape) activeAddShape.current(existingShape);
    },
    [drawing, drawingOwner, visibleShapes],
  );

  const movePiece = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol): boolean => {
      if (viewOnly || !availableDestinations.get(from)?.includes(to)) {
        return false;
      }
      const promotionChoices = getPromotionChoices(fen, from, to);
      if (promotionChoices.length > 0) {
        if (!promotion || !promotionChoices.includes(promotion)) {
          setPendingPromotion({
            from,
            to,
            choices: promotionChoices,
            color: new Chess(fen).turn(),
            fen,
          });
          return false;
        }
      } else if (promotion) {
        return false;
      }

      setAnnotationsHidden(true);
      setSelectedSquare(null);
      setTouchArrowStart(null);
      if (drawing === "temporary") setTemporaryShapes([]);
      return activeMove.current?.(from, to, promotion) !== false;
    },
    [
      availableDestinations,
      drawing,
      fen,
      setAnnotationsHidden,
      setSelectedSquare,
      setTemporaryShapes,
      setTouchArrowStart,
      viewOnly,
    ],
  );

  const choosePromotion = useCallback(
    (piece: PieceSymbol) => {
      if (!pendingPromotion) return;
      const selectedPromotion = pendingPromotion;
      setPendingPromotion(null);
      if (selectedPromotion.fen !== fen || !selectedPromotion.choices.includes(piece)) {
        return;
      }
      movePiece(selectedPromotion.from, selectedPromotion.to, piece);
    },
    [fen, movePiece, pendingPromotion],
  );

  const handleSquareClick = useCallback(({
    piece,
    square,
  }: {
    piece: { pieceType: string } | null;
    square: string;
  }) => {
    const target = square as Square;

    if (editMode) {
      onEditSquareClick?.(target, piece?.pieceType ?? null);
      return;
    }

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

    const clearedShapes = drawing === "save" && !onAnnotationVisibilityChange
      ? getClearedShapesAfterClick(editableShapes, 0, false)
      : null;
    if (clearedShapes) {
      onShapesChange?.(clearedShapes);
      setAnnotationVisibilityState({
        positionKey: activePositionKey,
        hidden: false,
        visibleShapes: null,
        externalVisibility: annotationVisibility,
      });
    } else {
      setAnnotationsHidden(true);
    }
    if (drawing === "temporary") setTemporaryShapes([]);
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
    activePositionKey,
    annotationVisibility,
    availableDestinations,
    drawing,
    drawingOwner,
    editableShapes,
    fen,
    movePiece,
    onAnnotationVisibilityChange,
    onShapesChange,
    selectedSquare,
    setSelectedSquare,
    setAnnotationsHidden,
    setTemporaryShapes,
    setTouchArrowStart,
    touchArrowStart,
    touchBrush,
    touchDrawingTool,
    viewOnly,
    editMode,
    onEditSquareClick,
  ]);

  const handleEditSquareRightClick = useCallback(({ square }: { square: string }) => {
    if (editMode) onEditRemovePiece?.(square as Square);
  }, [editMode, onEditRemovePiece]);

  const handlePaletteDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    const types = Array.from(event.dataTransfer.types);
    if (
      !editMode ||
      (!types.includes("application/x-chess-piece") && !types.includes("text/plain"))
    ) {
      return;
    }
    event.preventDefault();
  }, [editMode]);

  const handlePaletteDrop = useCallback((event: DragEvent<HTMLDivElement>) => {
    if (!editMode) return;
    const piece = parsePalettePieceCode(
      event.dataTransfer.getData("application/x-chess-piece") ||
      event.dataTransfer.getData("text/plain"),
    );
    if (!piece) return;
    event.preventDefault();
    event.stopPropagation();
    const board = event.currentTarget.querySelector(".chess-board");
    if (!board) return;
    const rect = board.getBoundingClientRect();
    const square = getSquareAtPoint(
      event.clientX,
      event.clientY,
      { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      orientation,
    );
    if (square) onPalettePieceDrop?.(square, piece);
  }, [editMode, onPalettePieceDrop, orientation]);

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
        const layers = visibleShapes
          .filter((shape) => shape.orig === square && (!shape.dest || shape.dest === shape.orig))
          .map((shape) => {
            const brush = shape.brush as keyof typeof BRUSH_COLORS;
            const color = BRUSH_COLORS[brush] ?? BRUSH_COLORS.green;
            return `linear-gradient(${color}66, ${color}66)`;
          });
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
    visibleShapes,
    touchArrowStart,
    touchDestinations,
    touchDrawingTool,
  ]);

  const boardId = `owned-chessboard-${useId().replace(/:/g, "")}`;
  const options = useMemo<ChessboardOptions>(
    () => ({
      id: boardId,
      position: editMode ? editablePosition ?? {} : fen,
      boardOrientation: orientation,
      boardStyle: {
        width: "100%",
        height: "100%",
        borderRadius: "14px",
        overflow: "hidden",
      },
      lightSquareStyle: { backgroundColor: "#dee3e6" },
      darkSquareStyle: { backgroundColor: "#8ca2ad" },
      showNotation: false,
      allowDragging: (editMode || !viewOnly) && !touchDrawingTool,
      allowDragOffBoard: editMode ? true : undefined,
      canDragPiece: ({ square }) =>
        (editMode || !viewOnly) &&
        !touchDrawingTool &&
        Boolean(square && (editMode
          ? editablePosition?.[square]
          : availableDestinations.get(square as Square)?.length)),
      onPieceDrop: ({ sourceSquare, targetSquare }) => {
        if (editMode) {
          return targetSquare
            ? onEditPieceDrop?.(sourceSquare as Square, targetSquare as Square) ?? false
            : onEditRemovePiece?.(sourceSquare as Square) ?? false;
        }
        return targetSquare
          ? movePiece(sourceSquare as Square, targetSquare as Square)
          : false;
      },
      onSquareClick: handleSquareClick,
      onSquareRightClick: editMode ? handleEditSquareRightClick : undefined,
      squareStyles,
      dropSquareStyle: {
        boxShadow: "inset 0 0 0 4px rgba(21, 120, 27, .7)",
      },
      animationDurationInMs: 180,
      showAnimations: true,
      arrows: getBoardArrows(
        visibleShapes,
        annotationsHidden ? null : bestMove,
        defaultArrowOptions.colors.default,
      ),
      arrowOptions: DRAWING_ARROW_OPTIONS,
      allowDrawingArrows: !editMode && drawing !== "off" && !touchDrawingTool,
      onArrowsChange: handleArrowsChange,
      onSquareMouseDown: handleBoardSquareMouseDown,
      onSquareMouseUp: handleBoardSquareMouseUp,
    }),
    [
      availableDestinations,
      annotationsHidden,
      bestMove,
      boardId,
      drawing,
      fen,
      editMode,
      editablePosition,
      handleArrowsChange,
      handleEditSquareRightClick,
      handleBoardSquareMouseDown,
      handleBoardSquareMouseUp,
      handleSquareClick,
      movePiece,
      onEditPieceDrop,
      onEditRemovePiece,
      orientation,
      squareStyles,
      touchDrawingTool,
      visibleShapes,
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
        <div
          className="chess-board-position"
          onDragOverCapture={handlePaletteDragOver}
          onDropCapture={handlePaletteDrop}
        >
          <div
            className="chess-board"
            role={viewOnly && drawing === "off" ? "img" : "group"}
            aria-label={`Chess position, ${orientation} side at the bottom`}
            onContextMenu={(event) => event.preventDefault()}
            onClickCapture={(event) => {
              if (!suppressNextSquareClick.current) return;
              suppressNextSquareClick.current = false;
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <Chessboard key={boardGeneration} options={options} />
          </div>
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
      <Dialog
        open={activePendingPromotion !== null}
        onOpenChange={(open) => {
          if (!open) setPendingPromotion(null);
        }}
        title="Choose promotion piece"
        className="w-[min(24rem,calc(100vw-2rem))]"
      >
        <div className="grid grid-cols-4 gap-2 p-4" role="group" aria-label="Promotion pieces">
          {activePendingPromotion?.choices.map((piece) => {
            const pieceKey = `${activePendingPromotion.color}${piece.toUpperCase()}` as keyof typeof defaultPieces;
            const PromotionPiece = defaultPieces[pieceKey];

            return (
              <button
                key={piece}
                type="button"
                aria-label={`Promote to ${PROMOTION_LABELS[piece]}`}
                onClick={() => choosePromotion(piece)}
                className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg border border-border bg-panel-2 px-2 py-2 text-sm font-medium text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className="h-10 w-10">
                  <PromotionPiece />
                </span>
                {PROMOTION_LABELS[piece]}
              </button>
            );
          })}
        </div>
      </Dialog>
      {showSymbols && symbolsHost && createPortal(symbolControls, symbolsHost)}
    </>
  );
}
