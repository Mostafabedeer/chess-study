import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getMoveNavigationBoundary } from "./keyboard-navigation.ts";

test("up and home keys navigate to the starting position", () => {
  assert.equal(getMoveNavigationBoundary("ArrowUp"), "start");
  assert.equal(getMoveNavigationBoundary("Home"), "start");
});

test("down and end keys navigate to the final move", () => {
  assert.equal(getMoveNavigationBoundary("ArrowDown"), "end");
  assert.equal(getMoveNavigationBoundary("End"), "end");
});

test("other keys do not select a move boundary", () => {
  assert.equal(getMoveNavigationBoundary("ArrowLeft"), null);
  assert.equal(getMoveNavigationBoundary("ArrowRight"), null);
  assert.equal(getMoveNavigationBoundary("a"), null);
});