import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getLocalDateTime, localDateTimeToUtc } from "./dates.ts";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import * as homeworkStats from "./stats.ts";

test("homework score is solved exercises over all exercises", () => {
  assert.equal(homeworkStats.getHomeworkScore(3, 4), 75);
  assert.equal(homeworkStats.getHomeworkScore(0, 4), 0);
  assert.equal(homeworkStats.getHomeworkScore(2, 0), null);
});

test("first-try rate uses attempted students and handles no attempts", () => {
  assert.equal(homeworkStats.getFirstTryRate(2, 4), 50);
  assert.equal(homeworkStats.getFirstTryRate(4, 3), 100);
  assert.equal(homeworkStats.getFirstTryRate(0, 0), null);
});

test("overdue ignores completed submissions and due dates not yet reached", () => {
  const now = new Date("2026-12-20T12:00:00.000Z");
  assert.equal(homeworkStats.isHomeworkOverdue("2026-12-20T11:59:59.000Z", "assigned", now), true);
  assert.equal(homeworkStats.isHomeworkOverdue("2026-12-20T13:00:00.000Z", "in_progress", now), false);
  assert.equal(homeworkStats.isHomeworkOverdue("2026-12-20T11:00:00.000Z", "completed", now), false);
  assert.equal(homeworkStats.isHomeworkOverdue(null, "assigned", now), false);
});

test("completed-late compares the completion and due instants", () => {
  assert.equal(
    homeworkStats.isCompletedLate("2026-12-20T12:00:00.000Z", "2026-12-20T12:00:01.000Z"),
    true,
  );
  assert.equal(
    homeworkStats.isCompletedLate("2026-12-20T12:00:00.000Z", "2026-12-20T12:00:00.000Z"),
    false,
  );
  assert.equal(homeworkStats.isCompletedLate(null, "2026-12-20T12:00:00.000Z"), false);
});

test("due dates are converted from and displayed in the coach time zone", () => {
  const dueAt = localDateTimeToUtc("2026-12-20", "18:00", "America/New_York");
  assert.equal(dueAt, "2026-12-20T23:00:00.000Z");
  assert.deepEqual(getLocalDateTime(dueAt, "America/New_York"), {
    date: "2026-12-20",
    time: "18:00",
  });
  assert.equal(localDateTimeToUtc("2026-03-08", "02:30", "America/New_York"), null);
  assert.equal(localDateTimeToUtc("2026-02-30", "18:00", "UTC"), null);
});

test("homework tabs keep active work separate and include completed work for review and past", () => {
  assert.equal(homeworkStats.belongsToHomeworkTab("active", false, ["assigned"]), true);
  assert.equal(homeworkStats.belongsToHomeworkTab("needs-review", false, ["completed", "in_progress"]), true);
  assert.equal(homeworkStats.belongsToHomeworkTab("past", false, ["completed", "reviewed"]), true);
  assert.equal(homeworkStats.belongsToHomeworkTab("past", true, ["assigned"]), true);
});

test("hardest exercise needs three attempts and a clear first-try gap", () => {
  const hardest = {
    exerciseId: "hard",
    title: "Back rank defense",
    attempted: 4,
    solvedFirstTry: 1,
  };
  assert.equal(
    homeworkStats.findHardestExercise([
      hardest,
      { exerciseId: "easy", title: "Mate in one", attempted: 4, solvedFirstTry: 4 },
      { exerciseId: "few", title: "Few tries", attempted: 2, solvedFirstTry: 0 },
    ]),
    hardest,
  );
  assert.equal(
    homeworkStats.findHardestExercise([
      hardest,
      { exerciseId: "close", title: "Close result", attempted: 5, solvedFirstTry: 2 },
    ]),
    null,
  );
  assert.equal(
    homeworkStats.findHardestExercise([
      { exerciseId: "only", title: "One candidate", attempted: 3, solvedFirstTry: 0 },
    ]),
    null,
  );
});