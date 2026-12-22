import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { buildPositionFen, clearPiecesOfColor, getCastlingEligibility, getEnPassantSquares, isLegalPositionFen, parsePalettePieceCode, parsePositionFen, POSITION_PRESETS, STARTING_POSITION_FEN, validatePositionFen } from "./position.ts";

test("palette piece codes accept the renderer's uppercase letters", () => {
  assert.deepEqual(parsePalettePieceCode("wK"), { color: "w", type: "k" });
  assert.deepEqual(parsePalettePieceCode("bQ"), { color: "b", type: "q" });
  assert.deepEqual(parsePalettePieceCode("wp"), { color: "w", type: "p" });
  assert.equal(parsePalettePieceCode("xK"), null);
  assert.equal(parsePalettePieceCode("wX"), null);
});

test("clearing one color preserves the other and removes invalid position metadata", () => {
  const position = parseOk("r3k2r/8/8/3Pp3/8/8/8/R3K2R b KQkq e6 0 1");
  const clearedWhite = clearPiecesOfColor(position, "w");
  assert.ok(Object.values(clearedWhite.board).every((piece) => piece?.color === "b"));
  assert.deepEqual(clearedWhite.castlingRights, ["k", "q"]);
  assert.equal(clearedWhite.enPassantSquare, null);

  const clearedBlack = clearPiecesOfColor(position, "b");
  assert.ok(Object.values(clearedBlack.board).every((piece) => piece?.color === "w"));
  assert.deepEqual(clearedBlack.castlingRights, ["K", "Q"]);
});

test("FEN parsing and building preserve placement, turn, rights, en passant and counters", () => {
  const parsed = parsePositionFen(
    "r3k2r/8/8/3Pp3/8/8/8/R3K2R b KQkq e6 4 22",
  );
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(
    buildPositionFen(parsed.position),
    "r3k2r/8/8/3Pp3/8/8/8/R3K2R b KQkq e6 4 22",
  );
});

test("FEN parser reports malformed fields and ranks clearly", () => {
  assert.deepEqual(parsePositionFen("not a fen"), {
    ok: false,
    error: "A FEN must contain six fields.",
  });
  assert.equal(parsePositionFen("9/8/8/8/8/8/8/8 w - - 0 1").ok, false);
  assert.equal(parsePositionFen("8/8/8/8/8/8/8/8 x - - 0 1").ok, false);
  assert.equal(parsePositionFen("8/8/8/8/8/8/8/8 w KK - 0 1").ok, false);
  assert.equal(parsePositionFen("8/8/8/8/8/8/8/8 w - e4 0 1").ok, false);
  assert.equal(parsePositionFen("8/8/8/8/8/8/8/8 w - - - 1").ok, false);
});

test("starting and empty presets build the expected FEN", () => {
  assert.equal(buildPositionFen(parseOk(STARTING_POSITION_FEN)), STARTING_POSITION_FEN);
  assert.equal(
    buildPositionFen(parseOk("8/8/8/8/8/8/8/8 w - - 0 1")),
    "8/8/8/8/8/8/8/8 w - - 0 1",
  );
  assert.equal(POSITION_PRESETS.length, 7);
});

test("position validation requires exactly one king of each color", () => {
  assert.ok(validatePositionFen("k7/8/8/8/8/8/8/8 w - - 0 1").includes("White must have exactly one king."));
  assert.ok(validatePositionFen("k6k/8/8/8/8/8/8/4K3 w - - 0 1").includes("Black must have exactly one king."));
});

test("position validation rejects pawns on either back rank", () => {
  assert.ok(validatePositionFen("k7/8/8/8/8/8/8/P3K3 w - - 0 1").includes("Pawns cannot be on the first or eighth rank."));
  assert.ok(validatePositionFen("k3p3/8/8/8/8/8/8/4K3 w - - 0 1").includes("Pawns cannot be on the first or eighth rank."));
});

test("position validation rejects adjacent kings", () => {
  assert.ok(validatePositionFen("8/8/8/8/8/8/4k3/4K3 w - - 0 1").includes("The kings cannot be on adjacent squares."));
});

test("position validation rejects check against the side not to move", () => {
  assert.ok(validatePositionFen("5k2/8/8/8/8/8/8/4KR2 w - - 0 1").includes("The side not to move cannot be in check."));
});

test("castling rights require the matching king and rook on their home squares", () => {
  const fen = "k7/8/8/8/8/8/8/4K3 w KQ - 0 1";
  const errors = validatePositionFen(fen);
  assert.ok(errors.some((error) => error.includes("right K requires the king on e1 and rook on h1")));
  assert.ok(errors.some((error) => error.includes("right Q requires the king on e1 and rook on a1")));
  assert.deepEqual(getCastlingEligibility(parseOk(STARTING_POSITION_FEN)), {
    K: true,
    Q: true,
    k: true,
    q: true,
  });
});

test("en passant requires a two-square pawn move and an adjacent capturing pawn", () => {
  const legal = "k7/8/8/3Pp3/8/8/8/4K3 w - e6 0 1";
  assert.equal(isLegalPositionFen(legal), true);
  assert.deepEqual(getEnPassantSquares(parseOk(legal)), ["e6"]);
  assert.ok(
    validatePositionFen("4k3/8/8/8/8/8/8/4K3 w - e6 0 1").includes(
      "The en passant square must match a recent two-square pawn move and an adjacent capturing pawn.",
    ),
  );
  assert.ok(validatePositionFen("k7/8/8/3Pp3/8/8/8/4K3 w - e6 1 1").includes(
    "The en passant square must match a recent two-square pawn move and an adjacent capturing pawn.",
  ));
  assert.ok(validatePositionFen("k7/4p3/8/3Pp3/8/8/8/4K3 w - e6 0 1").includes(
    "The en passant square must match a recent two-square pawn move and an adjacent capturing pawn.",
  ));
});

test("position presets other than the intentionally empty board are legal", () => {
  for (const preset of POSITION_PRESETS.filter(({ id }) => id !== "empty")) {
    assert.equal(isLegalPositionFen(preset.fen), true, `${preset.label} should be legal`);
  }
});

function parseOk(fen: string) {
  const result = parsePositionFen(fen);
  if (!result.ok) throw new Error(result.error);
  return result.position;
}