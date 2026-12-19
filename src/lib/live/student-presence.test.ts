import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { hasStudentPresence } from "./student-presence.ts";

const presenceMigration = readFileSync(
  new URL("../../../supabase/migrations/0018_student_presence.sql", import.meta.url),
  "utf8",
);

test("recognizes a student tracked in realtime presence", () => {
  assert.equal(
    hasStudentPresence({ studentId: [{ role: "student" }] }),
    true,
  );
});

test("does not report coaches or empty presence state as online students", () => {
  assert.equal(hasStudentPresence({ coachId: [{ role: "coach" }] }), false);
  assert.equal(hasStudentPresence({}), false);
});

test("handles malformed realtime presence safely", () => {
  assert.equal(hasStudentPresence(null), false);
  assert.equal(hasStudentPresence({ studentId: [null, "invalid"] }), false);
});

test("scopes presence reads to coaches and students to their own topic", () => {
  assert.match(presenceMigration, /student_presence_coach_read[\s\S]*?public\.is_coach\(\)/i);
  assert.match(
    presenceMigration,
    /student_presence_student_read[\s\S]*?student-presence:' \|\| \(select auth\.uid\(\)\)::text[\s\S]*?p\.role = 'student'/i,
  );
  assert.match(presenceMigration, /student_presence_student_track[\s\S]*?for insert/i);
});