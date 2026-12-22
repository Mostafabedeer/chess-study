import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getFirstIncompleteHomeworkItem, getStudentHomeworkBadgeCount, isStudentHomeworkDueSoon, isStudentHomeworkItemComplete } from "./student-progress.ts";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { findPgnPositionForFenNodes } from "./positions.ts";

test("homework progress treats solved, given-up and reviewed items as complete", () => {
  assert.equal(isStudentHomeworkItemComplete({ id: "a", itemType: "exercise", exerciseStatus: "solved" }), true);
  assert.equal(isStudentHomeworkItemComplete({ id: "b", itemType: "exercise", exerciseStatus: "gave_up" }), true);
  assert.equal(isStudentHomeworkItemComplete({ id: "c", itemType: "chapter", reviewedAt: "now" }), true);
  assert.equal(isStudentHomeworkItemComplete({ id: "d", itemType: "chapter" }), false);
  assert.equal(
    getFirstIncompleteHomeworkItem([
      { id: "a", itemType: "exercise", exerciseStatus: "solved" },
      { id: "b", itemType: "chapter" },
      { id: "c", itemType: "exercise" },
    ])?.id,
    "b",
  );
});

test("homework navigation badge counts new or due-soon unfinished assignments once", () => {
  const now = new Date("2026-12-20T12:00:00.000Z");
  assert.equal(
    getStudentHomeworkBadgeCount([
      { status: "assigned", dueAt: null },
      { status: "in_progress", dueAt: "2026-12-22T11:59:59.000Z" },
      { status: "in_progress", dueAt: "2026-12-22T12:00:01.000Z" },
      { status: "in_progress", dueAt: "2026-12-20T11:00:00.000Z" },
      { status: "completed", dueAt: "2026-12-20T11:00:00.000Z" },
      { status: "reviewed", dueAt: null },
    ], now),
    3,
  );
  assert.equal(isStudentHomeworkDueSoon("invalid", "in_progress", now), false);
  assert.equal(isStudentHomeworkDueSoon(null, "assigned", now), false);
});

test("exercise source position lookup checks the mainline and variations", () => {
  const nodes = [{
    ply: 1,
    san: "e4",
    fen: "after-e4",
    variations: [[{
      ply: 1,
      san: "d4",
      fen: "after-d4",
      variations: [],
    }]],
  }];
  assert.deepEqual(findPgnPositionForFenNodes(nodes, "after-e4"), {
    ply: 1,
    san: "e4",
    fen: "after-e4",
  });
  assert.equal(findPgnPositionForFenNodes(nodes, "after-d4")?.san, "d4");
  assert.equal(findPgnPositionForFenNodes(nodes, "not-present"), null);
});
