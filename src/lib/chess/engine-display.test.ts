import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getDisplayableEngineLines, getEngineDisplayDelay } from "./engine-display.ts";

test("engine output below display depth is ignored", () => {
  const lines = [
    { depth: 7, multipv: 1 },
    { depth: 8, multipv: 1 },
    { depth: 20, multipv: 2 },
  ];

  assert.deepEqual(getDisplayableEngineLines(lines), lines.slice(1));
});

test("engine updates are spaced by at least 150 milliseconds", () => {
  assert.equal(getEngineDisplayDelay(null, 1_000), 0);
  assert.equal(getEngineDisplayDelay(1_000, 1_000), 150);
  assert.equal(getEngineDisplayDelay(1_000, 1_149), 1);
  assert.equal(getEngineDisplayDelay(1_000, 1_150), 0);
  assert.equal(getEngineDisplayDelay(1_000, 1_250), 0);
});