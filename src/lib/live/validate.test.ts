import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { validateLiveState, validateLiveStateMessage } from "./validate.ts";

const chapterId = "chapter-1";
const chapterIds = new Set([chapterId]);
const state = {
  seq: 4,
  chapterId,
  path: [0],
  fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  lastMove: null,
  orientation: "white",
  shapes: [{ orig: "e2", dest: "e4", brush: "green", by: "coach" }],
  badge: null,
  tempLine: [],
  studentControl: false,
  sharing: true,
};

test("validates and whitelists a coach board state", () => {
  const result = validateLiveState(
    { ...state, engineLines: ["private"], privateNotes: "secret" },
    chapterIds,
  );

  assert.deepEqual(result, state);
  assert.equal(result && "engineLines" in result, false);
  assert.equal(result && "privateNotes" in result, false);
});

test("validates and preserves coach annotation visibility for the current position", () => {
  const visibility = {
    chapterId,
    path: [0],
    fen: state.fen,
    hidden: true,
    visibleShapes: [{ orig: "d2", dest: "d4", brush: "blue", by: "coach" }],
  };

  assert.deepEqual(
    validateLiveState({ ...state, annotationVisibility: visibility }, chapterIds),
    { ...state, annotationVisibility: visibility },
  );
  assert.equal(
    validateLiveState({
      ...state,
      annotationVisibility: { ...visibility, visibleShapes: [{ orig: "e9", brush: "red" }] },
    }, chapterIds),
    null,
  );
});

test("rejects malformed, oversized, and unknown-chapter states", () => {
  assert.equal(validateLiveState({ ...state, fen: "not a fen" }, chapterIds), null);
  assert.equal(validateLiveState({ ...state, shapes: [{ orig: "e2", brush: "script" }] }, chapterIds), null);
  assert.equal(validateLiveState({ ...state, chapterId: "other" }, chapterIds), null);
  assert.equal(validateLiveState({ ...state, path: [0, 0] }, chapterIds), null);
});

test("accepts coach messages only from the verified coach identity", () => {
  assert.deepEqual(
    validateLiveStateMessage({ ...state, senderId: "coach-1" }, "coach-1", chapterIds),
    state,
  );
  assert.equal(
    validateLiveStateMessage({ ...state, senderId: "student-1" }, "coach-1", chapterIds),
    null,
  );
});