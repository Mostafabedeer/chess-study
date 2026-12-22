import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { applyHomeworkUciMove, replayHomeworkUciLine } from "./homework.ts";

const STARTING_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

test("homework board applies legal UCI moves and rejects illegal input", () => {
  const firstMove = applyHomeworkUciMove(STARTING_FEN, "e2e4");
  assert.equal(firstMove?.san, "e4");
  assert.deepEqual(firstMove?.lastMove, ["e2", "e4"]);
  assert.equal(applyHomeworkUciMove(STARTING_FEN, "e2e5"), null);
  assert.equal(applyHomeworkUciMove(STARTING_FEN, "not-a-move"), null);
});

test("the selected start move follows the automatically replayed prefix", () => {
  const preview = replayHomeworkUciLine(STARTING_FEN, ["e2e4"]);
  assert.ok(preview);
  assert.equal(preview.sans[0], "e4");

  const selectedMove = applyHomeworkUciMove(preview.fen, "e7e5");
  assert.equal(selectedMove?.san, "e5");
  assert.equal(
    selectedMove?.fen,
    replayHomeworkUciLine(STARTING_FEN, ["e2e4", "e7e5"])?.fen,
  );
});

test("homework board restores accepted move lines and promotion choices", () => {
  const line = replayHomeworkUciLine(STARTING_FEN, ["e2e4", "e7e5"]);
  assert.deepEqual(line?.sans, ["e4", "e5"]);
  assert.deepEqual(line?.lastMove, ["e7", "e5"]);
  assert.equal(replayHomeworkUciLine(STARTING_FEN, ["e2e5"]), null);

  const promotion = applyHomeworkUciMove(
    "7k/4P3/8/8/8/8/8/4K3 w - - 0 1",
    "e7e8q",
  );
  assert.equal(promotion?.san, "e8=Q+");
  assert.match(promotion?.fen ?? "", /4Q2k/);
});