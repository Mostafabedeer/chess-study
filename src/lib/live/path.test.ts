import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { parsePgn } from "../chess/pgn.ts";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getLivePath } from "./path.ts";

test("live path anchors an unrecorded variation at the last shared move", () => {
  const chapter = parsePgn("1. e4 e5 2. Nf3 Nc6");
  const session = parsePgn("1. e4 e5 (1... d5 2. Nf3) 2. Nf3 Nc6");
  assert.equal(chapter.ok, true);
  assert.equal(session.ok, true);
  if (!chapter.ok || !session.ok) return;

  assert.deepEqual(getLivePath(chapter.tree, session.tree, [1, 0, 1]), {
    path: [0],
    tempLine: ["d5", "Nf3"],
  });
});

test("live path preserves moves already present in the chapter", () => {
  const parsed = parsePgn("1. e4 e5 2. Nf3 Nc6");
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.deepEqual(getLivePath(parsed.tree, parsed.tree, [1]), {
    path: [1],
    tempLine: [],
  });
});

test("live path keeps extending the full temporary line after several moves", () => {
  const chapter = parsePgn("1. e4 e5 2. Nf3 Nc6");
  const session = parsePgn("1. e4 e5 2. Nf3 (2. Bc4 Nc6 3. d4 Nf6) Nc6");
  assert.equal(chapter.ok, true);
  assert.equal(session.ok, true);
  if (!chapter.ok || !session.ok) return;

  assert.deepEqual(getLivePath(chapter.tree, session.tree, [2, 0, 0]), {
    path: [1],
    tempLine: ["Bc4"],
  });
  assert.deepEqual(getLivePath(chapter.tree, session.tree, [2, 0, 1]), {
    path: [1],
    tempLine: ["Bc4", "Nc6"],
  });
  assert.deepEqual(getLivePath(chapter.tree, session.tree, [2, 0, 2]), {
    path: [1],
    tempLine: ["Bc4", "Nc6", "d4"],
  });
});

test("live path walks through nested variations to find its chapter anchor", () => {
  const chapter = parsePgn("1. e4 e5 2. Nf3 Nc6");
  const session = parsePgn("1. e4 e5 2. Nf3 (2. Bc4 (2. Nf3 d6) Nc6) Nc6");
  assert.equal(chapter.ok, true);
  assert.equal(session.ok, true);
  if (!chapter.ok || !session.ok) return;

  assert.deepEqual(getLivePath(chapter.tree, session.tree, [2, 0, 0, 0, 0]), {
    path: [2],
    tempLine: [],
  });
  assert.deepEqual(getLivePath(chapter.tree, session.tree, [2, 0, 0, 0, 1]), {
    path: [2],
    tempLine: ["d6"],
  });
});