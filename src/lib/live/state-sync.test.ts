import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { acceptLiveSnapshot, shouldResyncLiveState } from "./state-sync.ts";

const snapshot = {
  seq: 12,
  chapterId: "chapter-1",
  path: [4],
  fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  lastMove: null,
  orientation: "white" as const,
  shapes: [],
  badge: null,
  tempLine: [],
  studentControl: false,
  sharing: true as const,
};

test("live state resync waits for three seconds without an accepted snapshot", () => {
  assert.equal(shouldResyncLiveState(1_000, 3_999), false);
  assert.equal(shouldResyncLiveState(1_000, 4_000), true);
});

test("new snapshots retain their authoritative FEN when the chapter path is unavailable", () => {
  const accepted = acceptLiveSnapshot(snapshot, 11, false);

  assert.ok(accepted);
  assert.equal(accepted.seq, snapshot.seq);
  assert.equal(accepted.fen, snapshot.fen);
  assert.equal(accepted.path, null);
});

test("stale snapshots are rejected without changing the current sequence", () => {
  assert.equal(acceptLiveSnapshot(snapshot, 12, true), null);
});