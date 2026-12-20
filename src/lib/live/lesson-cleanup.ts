import type { Json } from "../../types/database.types.ts";

const LESSON_CLEANUP_KEY = "lessonCleanup";

export function getLessonCleanupPreference(state: Json): boolean | null {
  if (!isJsonObject(state)) return null;
  const cleanup = state[LESSON_CLEANUP_KEY];
  if (!isJsonObject(cleanup) || typeof cleanup.keepInLessons !== "boolean") {
    return null;
  }
  return cleanup.keepInLessons;
}

export function preserveLessonCleanupPreference(
  snapshot: NonNullable<Json>,
  previousState: Json,
): NonNullable<Json> {
  const keepInLessons = getLessonCleanupPreference(previousState);
  if (keepInLessons === null || !isJsonObject(snapshot)) return snapshot;
  return { ...snapshot, [LESSON_CLEANUP_KEY]: { keepInLessons } };
}

export function hideLessonCleanupPreference(state: Json): Json {
  if (!isJsonObject(state) || !(LESSON_CLEANUP_KEY in state)) return state;
  const visibleState = { ...state };
  delete visibleState[LESSON_CLEANUP_KEY];
  return visibleState;
}

function isJsonObject(value: Json | undefined): value is { [key: string]: Json | undefined } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}