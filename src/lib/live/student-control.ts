import { Chess } from "chess.js";
import type {
  LiveActionPayload,
  LiveControlNoticePayload,
  LiveRejectedPayload,
  LiveRejectedReason,
  LiveShape,
  LiveStatePayload,
  LiveStateInput,
} from "./types";

const SQUARE_PATTERN = /^[a-h][1-8]$/;
const BRUSHES = new Set(["green", "red", "blue", "yellow"]);
const REJECTION_REASONS = new Set<LiveRejectedReason>([
  "not_allowed",
  "illegal",
  "stale",
  "paused",
  "rate_limited",
]);

export interface LiveActionContext {
  senderId: string;
  studentId: string;
  sharing: boolean;
  studentControl: boolean;
  detached: boolean;
  now: number;
  rateLimiter: LiveActionRateLimiter;
  resolvePath: (path: number[] | null) => {
    fen: string;
    lastMove: [string, string] | null;
  } | null;
}

export type LiveActionResult =
  | { ok: true; state: LiveStateInput }
  | { ok: false; reason: LiveRejectedReason };

export function validateLiveAction(value: unknown): LiveActionPayload | null {
  if (!isRecord(value) || !isValidId(value.actionId) || !isValidFen(value.baseFen)) {
    return null;
  }

  if (value.kind === "move") {
    if (
      !hasOnlyKeys(value, ["actionId", "baseFen", "kind", "from", "to", "promotion"]) ||
      !isSquare(value.from) ||
      !isSquare(value.to) ||
      (value.promotion !== undefined && !isPromotion(value.promotion))
    ) {
      return null;
    }
    return {
      actionId: value.actionId,
      baseFen: value.baseFen,
      kind: "move",
      from: value.from,
      to: value.to,
      ...(value.promotion ? { promotion: value.promotion } : {}),
    };
  }

  if (value.kind === "shapes") {
    if (
      !hasOnlyKeys(value, ["actionId", "baseFen", "kind", "shapes"]) ||
      !Array.isArray(value.shapes) ||
      value.shapes.length > 100 ||
      !value.shapes.every(isStudentShape)
    ) {
      return null;
    }
    return {
      actionId: value.actionId,
      baseFen: value.baseFen,
      kind: "shapes",
      shapes: value.shapes.map((shape) => ({
        orig: shape.orig,
        ...(shape.dest ? { dest: shape.dest } : {}),
        brush: shape.brush,
      })),
    };
  }

  if (
    value.kind === "goto" &&
    hasOnlyKeys(value, ["actionId", "baseFen", "kind", "path"]) &&
    isValidPath(value.path)
  ) {
    return {
      actionId: value.actionId,
      baseFen: value.baseFen,
      kind: "goto",
      path: value.path === null ? null : [...value.path],
    };
  }

  return null;
}

export function validateLiveStudentActionMessage(
  message: unknown,
  studentId: string,
): LiveActionPayload | null {
  const candidate = unwrapBroadcastPayload(message);
  if (!isRecord(candidate) || candidate.senderId !== studentId) return null;
  const action = { ...candidate };
  delete action.senderId;
  return validateLiveAction(action);
}

export function validateLiveControlRequestMessage(
  message: unknown,
  studentId: string,
): boolean {
  const candidate = unwrapBroadcastPayload(message);
  return (
    isRecord(candidate) &&
    hasOnlyKeys(candidate, ["senderId"]) &&
    candidate.senderId === studentId
  );
}

export function validateLiveRejectedMessage(
  message: unknown,
  coachId: string,
): LiveRejectedPayload | null {
  const candidate = unwrapBroadcastPayload(message);
  if (
    !isRecord(candidate) ||
    !hasOnlyKeys(candidate, ["senderId", "actionId", "reason"]) ||
    candidate.senderId !== coachId ||
    !isValidId(candidate.actionId) ||
    typeof candidate.reason !== "string" ||
    !REJECTION_REASONS.has(candidate.reason as LiveRejectedReason)
  ) {
    return null;
  }
  return {
    actionId: candidate.actionId,
    reason: candidate.reason as LiveRejectedReason,
  };
}

export function validateLiveControlNoticeMessage(
  message: unknown,
  coachId: string,
): LiveControlNoticePayload | null {
  const candidate = unwrapBroadcastPayload(message);
  if (
    !isRecord(candidate) ||
    !hasOnlyKeys(candidate, ["senderId", "message"]) ||
    candidate.senderId !== coachId ||
    candidate.message !== "Your coach is not ready yet"
  ) {
    return null;
  }
  return { message: candidate.message };
}

export function processStudentAction(
  state: LiveStateInput,
  action: LiveActionPayload,
  context: LiveActionContext,
): LiveActionResult {
  if (context.senderId !== context.studentId || context.detached) {
    return { ok: false, reason: "not_allowed" };
  }
  if (!context.sharing) return { ok: false, reason: "paused" };
  if (!context.studentControl) return { ok: false, reason: "not_allowed" };
  if (action.baseFen !== state.fen) return { ok: false, reason: "stale" };
  if (!context.rateLimiter.allow(context.now)) {
    return { ok: false, reason: "rate_limited" };
  }

  if (action.kind === "shapes") {
    const shapes = mergeLiveShapesByOwner(state.shapes, "student", action.shapes);
    if (shapes.length > 128) return { ok: false, reason: "illegal" };
    return {
      ok: true,
      state: {
        ...state,
        shapes,
      },
    };
  }

  if (action.kind === "goto") {
    const position = context.resolvePath(action.path);
    if (!position) return { ok: false, reason: "illegal" };
    return {
      ok: true,
      state: {
        ...state,
        path: action.path === null ? null : [...action.path],
        fen: position.fen,
        lastMove: position.lastMove,
        shapes: [],
        badge: null,
        annotationVisibility: undefined,
        tempLine: [],
      },
    };
  }

  try {
    const game = new Chess(state.fen);
    const move = game.move({
      from: action.from,
      to: action.to,
      ...(action.promotion ? { promotion: action.promotion } : {}),
    });
    return {
      ok: true,
      state: {
        ...state,
        fen: game.fen(),
        lastMove: [move.from, move.to],
        shapes: [],
        badge: null,
        annotationVisibility: undefined,
        tempLine: [...state.tempLine, move.san],
      },
    };
  } catch {
    return { ok: false, reason: "illegal" };
  }
}

export function mergeLiveShapesByOwner(
  current: LiveShape[],
  owner: LiveShape["by"],
  ownedShapes: Omit<LiveShape, "by">[],
): LiveShape[] {
  const otherOwners = current.filter((shape) => shape.by !== owner);
  const nextOwned = ownedShapes.map((shape) => ({ ...shape, by: owner }));
  return [...otherOwners, ...nextOwned];
}

export function sameLiveShape(
  left: Pick<LiveShape, "orig" | "dest" | "brush">,
  right: { orig: string; dest?: string; brush?: string },
): boolean {
  return (
    left.orig === right.orig &&
    left.dest === right.dest &&
    left.brush === (right.brush ?? "green")
  );
}

export function reconcilePendingLiveActions(
  pending: Map<string, LiveStatePayload>,
  accepted: LiveStatePayload,
): LiveStatePayload {
  let matchedActionId: string | null = null;
  for (const [actionId, predicted] of pending) {
    if (sameBoardState(predicted, accepted)) {
      matchedActionId = actionId;
      break;
    }
  }

  if (matchedActionId === null) {
    pending.clear();
    return accepted;
  }

  for (const actionId of pending.keys()) {
    pending.delete(actionId);
    if (actionId === matchedActionId) break;
  }
  const next = [...pending.values()].at(-1);
  return next
    ? {
        ...next,
        seq: accepted.seq,
        studentControl: accepted.studentControl,
        sharing: true,
      }
    : accepted;
}

export class LiveActionRateLimiter {
  private readonly acceptedAt: number[] = [];

  allow(now: number): boolean {
    while (this.acceptedAt.length && now - this.acceptedAt[0] >= 1000) {
      this.acceptedAt.shift();
    }
    if (this.acceptedAt.length >= 10) return false;
    this.acceptedAt.push(now);
    return true;
  }
}

export function createSerialLiveActionQueue<T>(
  handler: (action: T) => Promise<void> | void,
) {
  let queue = Promise.resolve();
  return (action: T) => {
    const next = queue.then(() => handler(action));
    queue = next.then(() => undefined, () => undefined);
    return next;
  };
}

function unwrapBroadcastPayload(value: unknown): unknown {
  if (isRecord(value) && isRecord(value.payload)) return value.payload;
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key));
}

function isValidId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9._:-]{1,64}$/.test(value);
}

function isSquare(value: unknown): value is string {
  return typeof value === "string" && SQUARE_PATTERN.test(value);
}

function isPromotion(value: unknown): value is "q" | "r" | "b" | "n" {
  return value === "q" || value === "r" || value === "b" || value === "n";
}

function isStudentShape(value: unknown): value is Omit<LiveShape, "by"> {
  return (
    isRecord(value) &&
    hasOnlyKeys(value, ["orig", "dest", "brush"]) &&
    isSquare(value.orig) &&
    (value.dest === undefined || isSquare(value.dest)) &&
    typeof value.brush === "string" &&
    BRUSHES.has(value.brush)
  );
}

function isValidFen(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 128) return false;
  try {
    new Chess(value);
    return true;
  } catch {
    return false;
  }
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

function sameBoardState(left: LiveStatePayload, right: LiveStatePayload): boolean {
  return (
    left.chapterId === right.chapterId &&
    left.fen === right.fen &&
    JSON.stringify(left.path) === JSON.stringify(right.path) &&
    JSON.stringify(left.tempLine) === JSON.stringify(right.tempLine) &&
    JSON.stringify(left.lastMove) === JSON.stringify(right.lastMove) &&
    left.orientation === right.orientation &&
    JSON.stringify(left.shapes) === JSON.stringify(right.shapes) &&
    JSON.stringify(left.badge) === JSON.stringify(right.badge) &&
    left.studentControl === right.studentControl
  );
}