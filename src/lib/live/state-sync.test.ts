import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { shouldResyncLiveState } from "./state-sync.ts";

test("live state resync waits for three seconds without an accepted snapshot", () => {
  assert.equal(shouldResyncLiveState(1_000, 3_999), false);
  assert.equal(shouldResyncLiveState(1_000, 4_000), true);
});