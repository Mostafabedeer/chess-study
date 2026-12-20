import type { LiveStateInput, LiveStatePayload } from "./types";

export function buildLiveStatePayload(
  state: LiveStateInput,
  seq: number,
): LiveStatePayload {
  return {
    seq,
    chapterId: state.chapterId,
    path: state.path ? [...state.path] : null,
    fen: state.fen,
    lastMove: state.lastMove ? [...state.lastMove] : null,
    orientation: state.orientation,
    shapes: state.shapes.map((shape) => ({
      orig: shape.orig,
      ...(shape.dest ? { dest: shape.dest } : {}),
      brush: shape.brush,
      by: shape.by,
    })),
    badge: state.badge ? { ...state.badge } : null,
    tempLine: [...state.tempLine],
    ...(state.annotationVisibility
      ? {
          annotationVisibility: {
            ...state.annotationVisibility,
            path: state.annotationVisibility.path
              ? [...state.annotationVisibility.path]
              : null,
            visibleShapes: state.annotationVisibility.visibleShapes?.map((shape) => ({
              ...shape,
            })) ?? null,
          },
        }
      : {}),
    studentControl: state.studentControl ?? false,
    sharing: true,
  };
}

export function createLiveSequence(startAt = 0): () => number {
  let sequence = startAt;
  return () => ++sequence;
}