import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getNotificationAvailability, getNotificationMessage } from "./notification-feedback.ts";

test("notification setup reports browser permission outcomes", () => {
  assert.equal(getNotificationAvailability(false, "default"), "unsupported");
  assert.equal(getNotificationAvailability(true, "granted"), "enabled");
  assert.equal(getNotificationAvailability(true, "denied"), "blocked");
  assert.equal(
    getNotificationAvailability(true, "default"),
    "permission-required",
  );
});

test("notification setup gives the student actionable feedback", () => {
  assert.match(getNotificationMessage("enabled"), /browser alert/);
  assert.match(getNotificationMessage("blocked"), /site settings/);
  assert.match(getNotificationMessage("permission-required"), /Choose Allow/);
  assert.match(getNotificationMessage("unsupported"), /aren't available/);
});