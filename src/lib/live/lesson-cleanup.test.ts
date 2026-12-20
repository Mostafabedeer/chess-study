import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getLessonCleanupPreference, hideLessonCleanupPreference, preserveLessonCleanupPreference } from "./lesson-cleanup.ts";

test("keeps the remove preference alongside successive live snapshots", () => {
  const state = { lessonCleanup: { keepInLessons: false } };
  const snapshot = { chapterId: "chapter-1", sharing: true };

  const saved = preserveLessonCleanupPreference(snapshot, state);

  assert.deepEqual(saved, {
    chapterId: "chapter-1",
    sharing: true,
    lessonCleanup: { keepInLessons: false },
  });
  assert.equal(getLessonCleanupPreference(saved), false);
});

test("hides internal lesson cleanup metadata from the student snapshot", () => {
  const state = {
    chapterId: "chapter-1",
    lessonCleanup: { keepInLessons: false },
  };

  assert.deepEqual(hideLessonCleanupPreference(state), { chapterId: "chapter-1" });
});

test("does not infer a removal preference from malformed state", () => {
  assert.equal(getLessonCleanupPreference(null), null);
  assert.equal(getLessonCleanupPreference({ lessonCleanup: { keepInLessons: "no" } }), null);
  assert.deepEqual(
    preserveLessonCleanupPreference({ chapterId: "chapter-1" }, {}),
    { chapterId: "chapter-1" },
  );
});