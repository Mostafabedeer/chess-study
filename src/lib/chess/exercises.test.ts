import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { buildCheckmateMoveSets, getExercisePosition, getExerciseQuestion, getExerciseStartingPoint, getExerciseStartingPosition, isValidExerciseFen, isValidExerciseStartMoveIndex, validateExerciseLines } from "./exercises.ts";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

test("exercise FEN and default question follow the side to move", () => {
  assert.equal(isValidExerciseFen(START_FEN), true);
  assert.equal(
    getExerciseQuestion("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1"),
    "Black to move. Find the best move.",
  );
  assert.equal(isValidExerciseFen("not a fen"), false);
});

test("solution validation replays every legal UCI move", () => {
  assert.deepEqual(validateExerciseLines(START_FEN, [["e2e4", "e7e5", "d2d4"]]), {
    ok: true,
    lines: [["e2e4", "e7e5", "d2d4"]],
  });
  assert.equal(validateExerciseLines(START_FEN, [["e2e5"]]).ok, false);
  assert.equal(validateExerciseLines(START_FEN, [[]]).ok, false);
});

test("solution positions can be replayed and checkmate candidates are precomputed", () => {
  const mateFen = "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4";
  const mateMoves = buildCheckmateMoveSets(mateFen, [["h5f7"]]);

  assert.equal(mateMoves.some(({ prefix, moves }) => prefix.length === 0 && moves.includes("h5f7")), true);
  assert.equal(getExercisePosition(START_FEN, ["e2e4", "e7e5"]), "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2");
  assert.equal(getExercisePosition(START_FEN, ["e2e5"]), null);
});

test("choosing a starting move keeps the full compatible lines and records the checkpoint", () => {
  const lines = [
    ["e2e4", "e7e5", "g1f3"],
    ["e2e4", "c7c5", "g1f3"],
    ["d2d4"],
  ];

  const result = getExerciseStartingPoint(START_FEN, lines, 0, 1);

  assert.ok(result);
  assert.equal(result.startMoveIndex, 1);
  assert.deepEqual(result.lines, [
    ["e2e4", "e7e5", "g1f3"],
    ["e2e4", "c7c5", "g1f3"],
  ]);
  assert.equal(result.activeLineIndex, 0);
  assert.equal(getExerciseStartingPoint(START_FEN, lines, 0, 3), null);
  assert.equal(isValidExerciseStartMoveIndex(1, result.lines), true);
  assert.equal(isValidExerciseStartMoveIndex(1, lines), false);
});

test("starting position is the position before the selected checkpoint move", () => {
  const lines = [["e2e4", "e7e5", "g1f3"]];
  const checkpointFen = getExerciseStartingPosition(START_FEN, lines, 1);

  assert.equal(checkpointFen, getExercisePosition(START_FEN, ["e2e4"]));
  assert.equal(getExerciseQuestion(checkpointFen ?? ""), "Black to move. Find the best move.");
  assert.equal(
    getExercisePosition(checkpointFen ?? "", ["e7e5"]),
    getExercisePosition(START_FEN, ["e2e4", "e7e5"]),
  );
  assert.equal(getExerciseStartingPosition(START_FEN, lines, null), START_FEN);
  assert.equal(getExerciseStartingPosition(START_FEN, lines, 3), null);
});