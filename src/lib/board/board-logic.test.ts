import assert from "node:assert/strict";
import test from "node:test";
import type { BoardShape } from "./board.ts";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { BOARD_BRUSH_COLORS, getBoardArrows, getBrushColor, getCheckedSquare, getLegalDestinations, getPromotionChoices, getSquareAtPoint, getSquareCenter, getVisibleBoardShapes, isLightSquare, toggleBoardShape } from "./board-logic.ts";

const boardRect = { left: 100, top: 50, width: 800, height: 800 };

test("square and coordinate math matches both board orientations", () => {
  assert.equal(getSquareAtPoint(150, 100, boardRect, "white"), "a8");
  assert.equal(getSquareAtPoint(850, 800, boardRect, "white"), "h1");
  assert.equal(getSquareAtPoint(150, 100, boardRect, "black"), "h1");
  assert.equal(getSquareAtPoint(850, 800, boardRect, "black"), "a8");
  assert.equal(getSquareAtPoint(99, 50, boardRect, "white"), null);
  assert.deepEqual(getSquareCenter("a1", "white"), { x: 6.25, y: 93.75 });
  assert.deepEqual(getSquareCenter("a1", "black"), { x: 93.75, y: 6.25 });
});

test("light and dark square colors follow chessboard square parity", () => {
  assert.equal(isLightSquare("a1"), false);
  assert.equal(isLightSquare("h1"), true);
  assert.equal(isLightSquare("a8"), true);
  assert.equal(isLightSquare("h8"), false);
  assert.equal(isLightSquare("e4"), true);
  assert.equal(isLightSquare("d4"), false);
});

test("modifier keys map to the four supported drawing colors", () => {
  assert.equal(getBrushColor({}), "green");
  assert.equal(getBrushColor({ ctrlKey: true }), "red");
  assert.equal(getBrushColor({ shiftKey: true }), "red");
  assert.equal(getBrushColor({ altKey: true }), "blue");
  assert.equal(getBrushColor({ metaKey: true }), "blue");
  assert.equal(getBrushColor({ ctrlKey: true, altKey: true }), "yellow");
  assert.equal(getBrushColor({ shiftKey: true, metaKey: true }), "yellow");
  assert.deepEqual(BOARD_BRUSH_COLORS, {
    green: "#15781B",
    red: "#882020",
    blue: "#003088",
    yellow: "#e68f00",
  });
});

test("shape toggles remove only a matching shape owned by the same person", () => {
  const coachShape: BoardShape = {
    orig: "e2",
    dest: "e4",
    brush: "green",
    by: "coach",
  };
  const studentShape: BoardShape = {
    ...coachShape,
    by: "student",
  };

  assert.deepEqual(toggleBoardShape([coachShape], studentShape), [
    coachShape,
    studentShape,
  ]);
  assert.deepEqual(toggleBoardShape([studentShape], studentShape), []);
});

test("board arrows include saved arrows and the best move, but not square highlights", () => {
  assert.deepEqual(
    getBoardArrows([
      { orig: "e2", dest: "e4", brush: "blue" },
      { orig: "f7", brush: "yellow" },
    ], { from: "g1", to: "f3" }),
    [
      { startSquare: "e2", endSquare: "e4", color: BOARD_BRUSH_COLORS.blue },
      { startSquare: "g1", endSquare: "f3", color: "#ffaa00" },
    ],
  );
});

test("board arrows are unique by route when saved arrows overlap", () => {
  assert.deepEqual(
    getBoardArrows(
      [
        { orig: "d2", dest: "d5", brush: "green" },
        { orig: "d2", dest: "d5", brush: "red" },
      ],
      { from: "d2", to: "d5" },
    ),
    [
      {
        startSquare: "d2",
        endSquare: "d5",
        color: BOARD_BRUSH_COLORS.green,
      },
    ],
  );
});

test("hiding board annotations leaves saved shapes intact", () => {
  const savedShapes: BoardShape[] = [
    { orig: "e2", dest: "e4", brush: "green" },
    { orig: "d4", brush: "blue" },
  ];

  assert.deepEqual(getVisibleBoardShapes(savedShapes, [], "save", true), []);
  assert.deepEqual(savedShapes, [
    { orig: "e2", dest: "e4", brush: "green" },
    { orig: "d4", brush: "blue" },
  ]);
  assert.deepEqual(
    getVisibleBoardShapes(savedShapes, [{ orig: "f7", brush: "yellow" }], "temporary"),
    [...savedShapes, { orig: "f7", brush: "yellow" }],
  );
});

test("drawing while annotations are hidden shows the new shape only", () => {
  const savedShapes: BoardShape[] = [
    { orig: "e2", dest: "e4", brush: "green" },
    { orig: "d4", brush: "blue" },
  ];
  const newlyDrawnShape: BoardShape = { orig: "f7", brush: "yellow" };

  assert.deepEqual(
    getVisibleBoardShapes(
      [...savedShapes, newlyDrawnShape],
      [],
      "save",
      true,
      [newlyDrawnShape],
    ),
    [newlyDrawnShape],
  );
});

test("legal destinations and promotion choices come from chess.js", () => {
  const fen = "7k/P7/8/8/8/8/8/7K w - - 0 1";
  const legalDestinations = getLegalDestinations(fen);

  assert.deepEqual(legalDestinations.get("a7"), ["a8"]);
  assert.deepEqual(getPromotionChoices(fen, "a7", "a8"), ["q", "r", "b", "n"]);
  assert.deepEqual(getPromotionChoices(fen, "a7", "a6"), []);

  const blackPromotionFen = "7k/8/8/8/8/8/p7/7K b - - 0 1";
  assert.deepEqual(
    getPromotionChoices(blackPromotionFen, "a2", "a1"),
    ["q", "r", "b", "n"],
  );
});

test("the side-to-move king square is identified when in check", () => {
  assert.equal(getCheckedSquare("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1"), "h8");
  assert.equal(getCheckedSquare("7k/8/6K1/8/8/8/8/8 w - - 0 1"), null);
});