import assert from "node:assert/strict";
import test from "node:test";
import type { BoardShape } from "@/src/lib/board/board";
import type { PgnNode } from "@/src/lib/chess/pgn";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getClearedShapesAfterClick, getLiveSessionShapes, getPgnAnnotationsFromShapes, getPgnNodeShapes, getPgnRootShapes } from "./annotation-shapes.ts";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { parsePgn, treeToPgn } from "../../lib/chess/pgn.ts";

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

test("initial-position PGN arrows and highlights map to board shapes", () => {
  const parsed = parsePgn("{[%cal Gg1f3] [%csl Rd4]} 1. e4");

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(getPgnRootShapes(parsed.tree), [
    { orig: "g1", dest: "f3", brush: "green" },
    { orig: "d4", brush: "red" },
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

test("arrows and circles round-trip through PGN annotation data in all four colors", () => {
  const node = {
    arrows: [
      { from: "e2", to: "e4", color: "green" },
      { from: "g1", to: "f3", color: "red" },
      { from: "d1", to: "h5", color: "blue" },
      { from: "a1", to: "a8", color: "yellow" },
    ],
    highlights: [
      { square: "d4", color: "green" },
      { square: "e5", color: "red" },
      { square: "c3", color: "yellow" },
      { square: "b2", color: "blue" },
    ],
  } as PgnNode;
  const shapes = getPgnNodeShapes(node);

  assert.deepEqual(getPgnAnnotationsFromShapes(shapes), {
    arrows: node.arrows,
    highlights: node.highlights,
  });
});

test("board arrows and circles round-trip through PGN commands", () => {
  const parsed = parsePgn(
    "1. e4 {[%cal Ge2e4,Re7e5,Bd1h5,Ya1a8] [%csl Gd4,Rc5,Yf6,Bb2]} *",
  );

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(getPgnAnnotationsFromShapes(getPgnNodeShapes(parsed.tree.moves[0])), {
    arrows: [
      { from: "e2", to: "e4", color: "green" },
      { from: "e7", to: "e5", color: "red" },
      { from: "d1", to: "h5", color: "blue" },
      { from: "a1", to: "a8", color: "yellow" },
    ],
    highlights: [
      { square: "d4", color: "green" },
      { square: "c5", color: "red" },
      { square: "f6", color: "yellow" },
      { square: "b2", color: "blue" },
    ],
  });

  const serialized = treeToPgn(parsed.tree);
  assert.match(serialized, /\[%cal Ge2e4,Re7e5,Bd1h5,Ya1a8\]/);
  assert.match(serialized, /\[%csl Gd4,Rc5,Yf6,Bb2\]/);
  const reparsed = parsePgn(serialized);
  assert.equal(reparsed.ok, true);
  if (!reparsed.ok) return;
  assert.deepEqual(
    getPgnAnnotationsFromShapes(getPgnNodeShapes(reparsed.tree.moves[0])),
    getPgnAnnotationsFromShapes(getPgnNodeShapes(parsed.tree.moves[0])),
  );
});