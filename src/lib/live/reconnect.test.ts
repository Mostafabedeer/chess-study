import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { getLiveReconnectDelay, shouldReconnectLiveChannel } from "./reconnect.ts";

test("live channel reconnect delay backs off and caps at 30 seconds", () => {
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7].map(getLiveReconnectDelay),
    [1_000, 2_000, 4_000, 8_000, 16_000, 30_000, 30_000],
  );
});

test("invalid reconnect attempts use the initial delay", () => {
  assert.equal(getLiveReconnectDelay(0), 1_000);
  assert.equal(getLiveReconnectDelay(-2), 1_000);
});

test("failed Realtime channel statuses request a reconnect", () => {
  assert.equal(shouldReconnectLiveChannel("CLOSED"), true);
  assert.equal(shouldReconnectLiveChannel("CHANNEL_ERROR"), true);
  assert.equal(shouldReconnectLiveChannel("TIMED_OUT"), true);
  assert.equal(shouldReconnectLiveChannel("SUBSCRIBED"), false);
});