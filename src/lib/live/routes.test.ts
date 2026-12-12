import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { shouldShowStudentLiveBanner } from "./routes.ts";

test("student live-session routes hide the invitation banner", () => {
  assert.equal(shouldShowStudentLiveBanner("/live/session-id"), false);
  assert.equal(shouldShowStudentLiveBanner("/live/session-id/"), false);
  assert.equal(shouldShowStudentLiveBanner("/my-studies"), true);
  assert.equal(shouldShowStudentLiveBanner("/live"), true);
});