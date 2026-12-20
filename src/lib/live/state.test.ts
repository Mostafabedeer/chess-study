import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { buildLiveStatePayload, createLiveSequence } from "./state.ts";

test("live state builder copies board state without private or engine data", () => {
  const input = {
    chapterId: "chapter-1",
    path: [0, 1],
    fen: "fen",
    lastMove: ["e2", "e4"] as [string, string],
    orientation: "white" as const,
    shapes: [{ orig: "e2", dest: "e4", brush: "green", by: "coach" as const }],
    badge: { square: "e4", symbol: "!" },
    tempLine: ["e4"],
    annotationVisibility: {
      chapterId: "chapter-1",
      path: [0, 1],
      fen: "fen",
      hidden: true,
      visibleShapes: [{ orig: "d2", dest: "d4", brush: "blue", by: "coach" as const }],
    },
    studentControl: false,
  };

  const payload = buildLiveStatePayload(input, 3);

  assert.deepEqual(payload, { ...input, studentControl: false, seq: 3, sharing: true });
  assert.notEqual(payload.path, input.path);
  assert.notEqual(payload.shapes, input.shapes);
  assert.notEqual(payload.annotationVisibility?.path, input.annotationVisibility.path);
  assert.notEqual(
    payload.annotationVisibility?.visibleShapes,
    input.annotationVisibility.visibleShapes,
  );
  assert.equal("evaluation" in payload, false);
  assert.equal("engineLines" in payload, false);
  assert.equal("privateNotes" in payload, false);
});

test("live sequence increases monotonically from its starting value", () => {
  const next = createLiveSequence(4);
  assert.deepEqual([next(), next(), next()], [5, 6, 7]);
});