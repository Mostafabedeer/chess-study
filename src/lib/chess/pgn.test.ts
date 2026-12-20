import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getMainLineMoveCount, parsePgn, treeToPgn } from "./pgn.ts";

test("main-line move count reports full moves, including a final white move", () => {
  const parsed = parsePgn("1. e4 e5 2. Nf3 Nc6 3. Bb5");

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(getMainLineMoveCount(parsed.tree), 3);
});

test("main-line move count pairs white and black plies", () => {
  const parsed = parsePgn("1. e4 e5 2. Nf3 Nc6");

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(getMainLineMoveCount(parsed.tree), 2);
});

test("main-line move count excludes alternate variations", () => {
  const parsed = parsePgn("1. e4 (1. d4 d5) e5 2. Nf3");

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(getMainLineMoveCount(parsed.tree), 2);
});

test("an empty main line has no moves", () => {
  const parsed = parsePgn("");

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(getMainLineMoveCount(parsed.tree), 0);
});

test("initial-position arrows and highlights survive PGN round-trips", () => {
  const parsed = parsePgn("{[%cal Gg1f3,Rb1c3] [%csl Yd4,Bc3]} 1. e4");

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.tree.rootArrows, [
    { color: "green", from: "g1", to: "f3" },
    { color: "red", from: "b1", to: "c3" },
  ]);
  assert.deepEqual(parsed.tree.rootHighlights, [
    { color: "yellow", square: "d4" },
    { color: "blue", square: "c3" },
  ]);

  const reparsed = parsePgn(treeToPgn(parsed.tree));
  assert.equal(reparsed.ok, true);
  if (!reparsed.ok) return;
  assert.deepEqual(reparsed.tree.rootArrows, parsed.tree.rootArrows);
  assert.deepEqual(reparsed.tree.rootHighlights, parsed.tree.rootHighlights);
  assert.deepEqual(reparsed.tree.moves[0].arrows, []);
  assert.deepEqual(reparsed.tree.moves[0].highlights, []);
});

test("headers, comments, variations, NAGs and move shapes survive PGN round-trips", () => {
  const parsed = parsePgn(`[Event "Parser coverage"]
[Site "Local"]
[Result "*"]

1. e4 $1 {Central control [%cal Gg1f3,Rb1c3] [%csl Yd4,Bc3]} (1. d4 d5 {Queen's pawn}) 1... e5 $6 *`);

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.tree.headers.Event, "Parser coverage");
  assert.equal(parsed.tree.headers.Site, "Local");
  assert.equal(parsed.tree.result, "*");
  assert.equal(parsed.tree.moves[0].comment, "Central control");
  assert.deepEqual(parsed.tree.moves[0].nags, [1]);
  assert.deepEqual(parsed.tree.moves[0].arrows, [
    { color: "green", from: "g1", to: "f3" },
    { color: "red", from: "b1", to: "c3" },
  ]);
  assert.deepEqual(parsed.tree.moves[0].highlights, [
    { color: "yellow", square: "d4" },
    { color: "blue", square: "c3" },
  ]);
  assert.deepEqual(
    parsed.tree.moves[0].variations[0].map((node) => node.san),
    ["d4", "d5"],
  );
  assert.equal(parsed.tree.moves[0].variations[0][1].comment, "Queen's pawn");
  assert.deepEqual(parsed.tree.moves[1].nags, [6]);

  const reparsed = parsePgn(treeToPgn(parsed.tree));
  assert.equal(reparsed.ok, true);
  if (!reparsed.ok) return;
  assert.equal(reparsed.tree.headers.Event, parsed.tree.headers.Event);
  assert.equal(reparsed.tree.moves[0].comment, parsed.tree.moves[0].comment);
  assert.deepEqual(reparsed.tree.moves[0].nags, parsed.tree.moves[0].nags);
  assert.deepEqual(reparsed.tree.moves[0].arrows, parsed.tree.moves[0].arrows);
  assert.deepEqual(reparsed.tree.moves[0].highlights, parsed.tree.moves[0].highlights);
  assert.deepEqual(
    reparsed.tree.moves[0].variations[0].map((node) => node.san),
    ["d4", "d5"],
  );
  assert.deepEqual(reparsed.tree.moves[1].nags, [6]);
});