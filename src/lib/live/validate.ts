import { Chess, type Square } from "chess.js";
import type {
  LiveBadge,
  LiveShape,
  LiveStateEventPayload,
} from "./types";

const SQUARE_PATTERN = /^[a-h][1-8]$/;
const BRUSHES = new Set(["green", "red", "blue", "yellow"]);
const MOVE_SYMBOLS = new Set(["!", "?", "!!", "??", "!?", "?!"]);

export function validateLiveState(
  value: unknown,
  chapterIds: ReadonlySet<string>,
): LiveStateEventPayload | null {
  if (!isRecord(value) || typeof value.sharing !== "boolean") return null;

  if (value.sharing === false) {
    if (value.seq !== undefined && !isSequence(value.seq)) return null;
    return value.seq === undefined
      ? { sharing: false }
      : { sharing: false, seq: value.seq };
  }

  if (
    !isSequence(value.seq) ||
    typeof value.chapterId !== "string" ||
    !chapterIds.has(value.chapterId) ||
    !isValidPath(value.path) ||
    typeof value.fen !== "string" ||
    value.fen.length > 128 ||
    !isValidFen(value.fen) ||
    !isValidLastMove(value.lastMove) ||
    (value.orientation !== "white" && value.orientation !== "black") ||
    (value.studentControl !== undefined && typeof value.studentControl !== "boolean") ||
    !isValidShapes(value.shapes) ||
    (value.annotationVisibility !== undefined &&
      !isValidAnnotationVisibility(value.annotationVisibility, chapterIds)) ||
    !isValidBadge(value.badge) ||
    !isValidTempLine(value.tempLine)
  ) {
    return null;
  }

  return {
    seq: value.seq,
    chapterId: value.chapterId,
    path: value.path === null ? null : [...value.path],
    fen: value.fen,
    lastMove: value.lastMove === null ? null : [...value.lastMove],
    orientation: value.orientation,
    shapes: value.shapes.map((shape) => ({
      orig: shape.orig,
      ...(shape.dest ? { dest: shape.dest } : {}),
      brush: shape.brush,
      by: shape.by === "student" ? "student" : "coach",
    })),
    badge: value.badge ? { ...value.badge } : null,
    tempLine: [...value.tempLine],
    ...(value.annotationVisibility
      ? {
          annotationVisibility: {
            chapterId: value.annotationVisibility.chapterId,
            path: value.annotationVisibility.path === null
              ? null
              : [...value.annotationVisibility.path],
            fen: value.annotationVisibility.fen,
            hidden: value.annotationVisibility.hidden,
            visibleShapes: value.annotationVisibility.visibleShapes === null
              ? null
              : value.annotationVisibility.visibleShapes.map((shape) => ({
                  orig: shape.orig,
                  ...(shape.dest ? { dest: shape.dest } : {}),
                  brush: shape.brush,
                  by: shape.by === "student" ? "student" : "coach",
                })),
          },
        }
      : {}),
    studentControl: value.studentControl === true,
    sharing: true,
  };
}

export function validateLiveStateMessage(
  message: unknown,
  coachId: string,
  chapterIds: ReadonlySet<string>,
): LiveStateEventPayload | null {
  const candidate = unwrapBroadcastPayload(message);
  if (!isRecord(candidate) || candidate.senderId !== coachId) return null;
  return validateLiveState(candidate, chapterIds);
}

export function validateLiveEndedMessage(
  message: unknown,
  coachId: string,
): { reason: string } | null {
  const candidate = unwrapBroadcastPayload(message);
  if (
    !isRecord(candidate) ||
    candidate.senderId !== coachId ||
    typeof candidate.reason !== "string" ||
    candidate.reason.length > 80
  ) {
    return null;
  }
  return { reason: candidate.reason };
}

function unwrapBroadcastPayload(value: unknown): unknown {
  if (isRecord(value) && isRecord(value.payload)) return value.payload;
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSequence(value: unknown): value is number {
  return Number.isSafeInteger(value) && typeof value === "number" && value >= 0;
}

function isValidPath(value: unknown): value is number[] | null {
  return (
    value === null ||
    (Array.isArray(value) &&
      value.length > 0 &&
      value.length <= 255 &&
      value.length % 2 === 1 &&
      value.every((part) => Number.isSafeInteger(part) && part >= 0))
  );
}

function isValidFen(value: string): boolean {
  try {
    new Chess(value);
    return true;
  } catch {
    return false;
  }
}

function isValidLastMove(value: unknown): value is [Square, Square] | null {
  return (
    value === null ||
    (Array.isArray(value) &&
      value.length === 2 &&
      value.every(
        (square) => typeof square === "string" && SQUARE_PATTERN.test(square),
      ))
  );
}

function isValidShapes(value: unknown): value is LiveShape[] {
  return (
    Array.isArray(value) &&
    value.length <= 100 &&
    value.every(
      (shape) =>
        isRecord(shape) &&
        typeof shape.orig === "string" &&
        SQUARE_PATTERN.test(shape.orig) &&
        (shape.dest === undefined ||
          (typeof shape.dest === "string" && SQUARE_PATTERN.test(shape.dest))) &&
        typeof shape.brush === "string" &&
        BRUSHES.has(shape.brush) &&
        (shape.by === undefined || shape.by === "coach" || shape.by === "student"),
    )
  );
}

function isValidAnnotationVisibility(
  value: unknown,
  chapterIds: ReadonlySet<string>,
): value is {
  chapterId: string;
  path: number[] | null;
  fen: string;
  hidden: boolean;
  visibleShapes: LiveShape[] | null;
} {
  return (
    isRecord(value) &&
    typeof value.chapterId === "string" &&
    chapterIds.has(value.chapterId) &&
    isValidPath(value.path) &&
    typeof value.fen === "string" &&
    value.fen.length <= 128 &&
    isValidFen(value.fen) &&
    typeof value.hidden === "boolean" &&
    (value.visibleShapes === null || isValidShapes(value.visibleShapes))
  );
}

function isValidBadge(value: unknown): value is LiveBadge | null {
  return (
    value === null ||
    (isRecord(value) &&
      typeof value.square === "string" &&
      SQUARE_PATTERN.test(value.square) &&
      typeof value.symbol === "string" &&
      MOVE_SYMBOLS.has(value.symbol))
  );
}

function isValidTempLine(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 100 &&
    value.every(
      (san) => typeof san === "string" && san.length > 0 && san.length <= 20,
    )
  );
}