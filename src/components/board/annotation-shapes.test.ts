import assert from "node:assert/strict";
import test from "node:test";
import type { BoardShape } from "@/src/lib/board/board";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getClearedShapesAfterClick, getLiveSessionShapes } from "./annotation-shapes.ts";

test("live-session snapshots include arrows and circles drawn at the chapter start", () => {
  const rootShapes: BoardShape[] = [
    { orig: "e2", dest: "e4", brush: "green" },
    { orig: "d5", brush: "red" },
  ];

  assert.deepEqual(getLiveSessionShapes(null, rootShapes), [
    { orig: "e2", dest: "e4", brush: "green" },
    { orig: "d5", brush: "red" },
  ]);
});

test("a plain left click clears all arrows and circles without clearing on Shift-click", () => {
  const shapes: BoardShape[] = [
    { orig: "e2", dest: "e4", brush: "green" },
    { orig: "d5", brush: "red" },
  ];

  assert.deepEqual(getClearedShapesAfterClick(shapes, 0, false), []);
  assert.equal(getClearedShapesAfterClick(shapes, 0, true), null);
  assert.equal(getClearedShapesAfterClick(shapes, 2, false), null);
});