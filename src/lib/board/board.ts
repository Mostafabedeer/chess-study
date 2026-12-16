import type { Square } from "chess.js";
import { Chessground } from "chessground";
import type { Api } from "chessground/api";
import type { Config } from "chessground/config";
import type { DrawBrushes, DrawShape } from "chessground/draw";
import "chessground/assets/chessground.base.css";
import "@/src/styles/board/chess-board.css";
import "@/src/styles/board/pieces.css";

export type BoardShape = DrawShape;
export type BoardBrushes = DrawBrushes;
export type BoardOrientation = "white" | "black";

export interface BoardConfiguration {
  fen: string;
  orientation: BoardOrientation;
  lastMove?: [Square, Square] | null;
  viewOnly: boolean;
  coordinates: boolean;
  movable: {
    enabled: boolean;
    legalMoves?: Map<Square, Square[]>;
  };
  drawing: {
    enabled: boolean;
    visible: boolean;
    eraseOnClick: boolean;
    shapes: BoardShape[];
    autoShapes: BoardShape[];
    brushes: BoardBrushes;
  };
}

export interface BoardEvents {
  onMove?: (from: Square, to: Square) => boolean | void;
  onShapeChange?: (shapes: BoardShape[]) => void;
  onResize?: () => void;
}

export interface BoardController {
  update(configuration: BoardConfiguration): void;
  setPosition(fen: string, shapes?: BoardShape[]): void;
  setOrientation(orientation: BoardOrientation): void;
  setLastMove(lastMove: [Square, Square] | null): void;
  setShapes(shapes: BoardShape[]): void;
  setMovable(movable: BoardConfiguration["movable"]): void;
  setCoordinates(enabled: boolean): void;
  setDrawing(drawing: BoardConfiguration["drawing"]): void;
  setEvents(events: BoardEvents): void;
  observeResize(element: Element): () => void;
  redraw(): void;
  destroy(): void;
}

class ChessgroundBoard implements BoardController {
  private readonly ground: Api;
  private configuration: BoardConfiguration;
  private events: BoardEvents;

  constructor(
    element: HTMLElement,
    configuration: BoardConfiguration,
    events: BoardEvents,
  ) {
    this.configuration = configuration;
    this.events = events;
    this.ground = Chessground(element, this.toConfig(configuration));
  }

  update(configuration: BoardConfiguration): void {
    this.configuration = configuration;
    this.ground.set(this.toConfig(configuration));
  }

  setPosition(fen: string, shapes?: BoardShape[]): void {
    this.configuration = {
      ...this.configuration,
      fen,
      ...(shapes
        ? { drawing: { ...this.configuration.drawing, shapes } }
        : {}),
    };
    this.ground.set({
      fen,
      ...(shapes ? { drawable: { shapes } } : {}),
    });
  }

  setOrientation(orientation: BoardOrientation): void {
    this.configuration = { ...this.configuration, orientation };
    this.ground.set({ orientation });
  }

  setLastMove(lastMove: [Square, Square] | null): void {
    this.configuration = { ...this.configuration, lastMove };
    this.ground.set({ lastMove: lastMove ?? undefined });
  }

  setShapes(shapes: BoardShape[]): void {
    this.configuration = {
      ...this.configuration,
      drawing: { ...this.configuration.drawing, shapes },
    };
    this.ground.set({ drawable: { shapes } });
  }

  setMovable(movable: BoardConfiguration["movable"]): void {
    this.configuration = { ...this.configuration, movable };
    this.ground.set(this.toConfig(this.configuration));
  }

  setCoordinates(enabled: boolean): void {
    this.configuration = { ...this.configuration, coordinates: enabled };
    this.ground.set({ coordinates: enabled });
  }

  setDrawing(drawing: BoardConfiguration["drawing"]): void {
    this.configuration = { ...this.configuration, drawing };
    this.ground.set(this.toConfig(this.configuration));
  }

  setEvents(events: BoardEvents): void {
    this.events = events;
  }

  observeResize(element: Element): () => void {
    const observer = new ResizeObserver(() => {
      this.redraw();
      this.events.onResize?.();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }

  redraw(): void {
    this.ground.redrawAll();
  }

  destroy(): void {
    this.ground.destroy();
  }

  private toConfig(configuration: BoardConfiguration): Config {
    const turnColor = getTurnColor(configuration.fen);
    return {
      fen: configuration.fen,
      orientation: configuration.orientation,
      turnColor,
      lastMove: configuration.lastMove ?? undefined,
      viewOnly: configuration.viewOnly && !configuration.drawing.enabled,
      disableContextMenu: true,
      coordinates: configuration.coordinates,
      highlight: { lastMove: true },
      movable: {
        free: false,
        color: configuration.movable.enabled ? turnColor : undefined,
        dests: configuration.movable.legalMoves
          ? new Map(configuration.movable.legalMoves)
          : undefined,
        events: {
          after: (from, to) =>
            this.events.onMove?.(from as Square, to as Square),
        },
      },
      draggable: { enabled: configuration.movable.enabled },
      selectable: { enabled: configuration.movable.enabled },
      drawable: {
        ...configuration.drawing,
        onChange: (shapes) => this.events.onShapeChange?.(shapes),
      },
    };
  }
}

export function createBoard(
  element: HTMLElement,
  configuration: BoardConfiguration,
  events: BoardEvents,
): BoardController {
  return new ChessgroundBoard(element, configuration, events);
}

function getTurnColor(fen: string): BoardOrientation {
  return fen.split(" ")[1] === "b" ? "black" : "white";
}