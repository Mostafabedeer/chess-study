import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { parseUciInfoLine } from "./engine.ts";

test("engine line exposes its first principal-variation move", () => {
  const line = parseUciInfoLine(
    "info depth 20 multipv 1 score cp 35 pv e2e4 e7e5 g1f3",
    "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  );

  assert.deepEqual(line?.bestMove, { from: "e2", to: "e4" });
});

test("engine best move preserves the selected promotion piece", () => {
  const line = parseUciInfoLine(
    "info depth 12 score cp 900 pv a7a8n",
    "7k/P7/8/8/8/8/8/7K w - - 0 1",
  );

  assert.deepEqual(line?.bestMove, { from: "a7", to: "a8", promotion: "n" });
});