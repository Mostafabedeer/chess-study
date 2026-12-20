import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { createSerialLiveActionQueue, LiveActionRateLimiter, mergeLiveShapesByOwner, processStudentAction, reconcilePendingLiveActions, validateLiveAction, validateLiveStudentActionMessage } from "./student-control.ts";
import type { LiveActionContext } from "./student-control.ts";
import type { LiveActionPayload, LiveStateInput, LiveStatePayload } from "./types.ts";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";

function makeState(fen = START_FEN): LiveStateInput {
  return {
    chapterId: "chapter-1",
    path: null,
    fen,
    lastMove: null,
    orientation: "white",
    shapes: [{ orig: "e2", dest: "e4", brush: "green", by: "coach" }],
    badge: null,
    tempLine: [],
    studentControl: true,
  };
}

function move(
  actionId = "action-1",
  baseFen = START_FEN,
): Extract<LiveActionPayload, { kind: "move" }> {
  return { actionId, baseFen, kind: "move", from: "e2", to: "e4" };
}

function context(
  overrides: Partial<Parameters<typeof processStudentAction>[2]> = {},
): LiveActionContext {
  return {
    senderId: "student-1",
    studentId: "student-1",
    sharing: true,
    studentControl: true,
    detached: false,
    now: 1_000,
    rateLimiter: new LiveActionRateLimiter(),
    resolvePath: (path: number[] | null) =>
      path === null ? { fen: START_FEN, lastMove: null } : null,
    ...overrides,
  };
}

test("validates student action fields and sender identity", () => {
  assert.deepEqual(validateLiveAction(move()), move());
  assert.equal(validateLiveAction({ ...move(), to: "e9" }), null);
  assert.equal(validateLiveAction({ ...move(), engineLines: ["private"] }), null);
  assert.deepEqual(
    validateLiveStudentActionMessage({ ...move(), senderId: "student-1" }, "student-1"),
    move(),
  );
  assert.equal(
    validateLiveStudentActionMessage({ ...move(), senderId: "other-student" }, "student-1"),
    null,
  );
});

test("accepts a legal student move and rejects illegal or disabled actions", () => {
  const accepted = processStudentAction(makeState(), move(), context());
  assert.equal(accepted.ok, true);
  if (accepted.ok) {
    assert.equal(accepted.state.fen, AFTER_E4);
    assert.deepEqual(accepted.state.tempLine, ["e4"]);
    assert.deepEqual(accepted.state.shapes, []);
  }

  const illegal = processStudentAction(
    makeState(),
    { ...move(), to: "e5" },
    context(),
  );
  assert.deepEqual(illegal, { ok: false, reason: "illegal" });
  assert.deepEqual(
    processStudentAction(makeState(), move(), context({ studentControl: false })),
    { ok: false, reason: "not_allowed" },
  );
  assert.deepEqual(
    processStudentAction(
      makeState(),
      move(),
      context({ sharing: false, studentControl: false }),
    ),
    { ok: false, reason: "paused" },
  );
  assert.deepEqual(
    processStudentAction(makeState(), move(), context({ detached: true })),
    { ok: false, reason: "not_allowed" },
  );
});

test("a move clears visibility scoped to the previous position", () => {
  const state = makeState();
  state.annotationVisibility = {
    chapterId: state.chapterId,
    path: state.path,
    fen: state.fen,
    hidden: true,
    visibleShapes: null,
  };

  const result = processStudentAction(state, move(), context());

  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.state.annotationVisibility, undefined);
});

test("rejects an action based on a stale board position", () => {
  assert.deepEqual(
    processStudentAction(makeState(AFTER_E4), move(), context()),
    { ok: false, reason: "stale" },
  );
});

test("accepts only navigable chapter positions and applies promotion choices", () => {
  const gotoState = processStudentAction(
    makeState(),
    { actionId: "goto-1", baseFen: START_FEN, kind: "goto", path: [0] },
    context({
      resolvePath: (path) => path?.[0] === 0
        ? { fen: AFTER_E4, lastMove: ["e2", "e4"] }
        : null,
    }),
  );
  assert.equal(gotoState.ok, true);
  if (gotoState.ok) {
    assert.equal(gotoState.state.fen, AFTER_E4);
    assert.deepEqual(gotoState.state.path, [0]);
  }
  assert.deepEqual(
    processStudentAction(
      makeState(),
      { actionId: "goto-2", baseFen: START_FEN, kind: "goto", path: [1] },
      context(),
    ),
    { ok: false, reason: "illegal" },
  );

  const promotionState = makeState("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
  const promoted = processStudentAction(
    promotionState,
    {
      actionId: "promotion-1",
      baseFen: promotionState.fen,
      kind: "move",
      from: "a7",
      to: "a8",
      promotion: "q",
    },
    context(),
  );
  assert.equal(promoted.ok, true);
  if (promoted.ok) assert.match(promoted.state.fen, /Q/);
});

test("limits a student to ten accepted actions per rolling second", () => {
  const limiter = new LiveActionRateLimiter();
  assert.deepEqual(
    Array.from({ length: 10 }, () => limiter.allow(1_000)),
    Array(10).fill(true),
  );
  assert.equal(limiter.allow(1_000), false);
  assert.equal(limiter.allow(2_000), true);
});

test("serializes simultaneous actions so the second sees the first position", async () => {
  let state = makeState();
  let secondResult: ReturnType<typeof processStudentAction> | null = null;
  const process = createSerialLiveActionQueue((action: LiveActionPayload) => {
    const result = processStudentAction(state, action, context({
      rateLimiter: limiter,
      now: 1_000,
    }));
    if (result.ok) state = result.state;
    else secondResult = result;
  });
  const limiter = new LiveActionRateLimiter();

  await Promise.all([process(move("first")), process(move("second"))]);

  assert.equal(state.fen, AFTER_E4);
  assert.deepEqual(secondResult, { ok: false, reason: "stale" });
});

test("rejects a student move when the coach moves first", () => {
  const coachState = makeState(AFTER_E4);
  assert.deepEqual(
    processStudentAction(coachState, move(), context()),
    { ok: false, reason: "stale" },
  );
});

test("student shape updates preserve coach shapes and remove only student shapes", () => {
  const coachShape = { orig: "a1", dest: "a8", brush: "red", by: "coach" as const };
  const studentShape = { orig: "b1", dest: "c3", brush: "blue", by: "student" as const };
  const merged = mergeLiveShapesByOwner(
    [coachShape, studentShape],
    "student",
    [{ orig: "d2", dest: "d4", brush: "yellow" }],
  );

  assert.deepEqual(merged, [
    coachShape,
    { orig: "d2", dest: "d4", brush: "yellow", by: "student" },
  ]);
});

test("acknowledging one action preserves the next optimistic action", () => {
  const first: LiveStatePayload = {
    ...makeState(AFTER_E4),
    shapes: [],
    tempLine: ["e4"],
    studentControl: true,
    seq: 1,
    sharing: true,
  };
  const second: LiveStatePayload = {
    ...first,
    tempLine: ["e4", "e5"],
    seq: 2,
  };
  const pending = new Map([
    ["action-1", first],
    ["action-2", second],
  ]);

  assert.deepEqual(reconcilePendingLiveActions(pending, first), { ...second, seq: first.seq });
  assert.deepEqual([...pending.keys()], ["action-2"]);
  assert.deepEqual(reconcilePendingLiveActions(pending, second), second);
  assert.equal(pending.size, 0);
});

test("control revoked while an action is queued prevents the action", async () => {
  let studentControl = true;
  let release!: () => void;
  let started!: () => void;
  const barrier = new Promise<void>((resolve) => { release = resolve; });
  const entered = new Promise<void>((resolve) => { started = resolve; });
  let result: ReturnType<typeof processStudentAction> | null = null;
  const process = createSerialLiveActionQueue(async (action: LiveActionPayload) => {
    started();
    await barrier;
    result = processStudentAction(
      makeState(),
      action,
      context({ studentControl }),
    );
  });
  const pending = process(move());

  await entered;
  studentControl = false;
  release();
  await pending;

  assert.deepEqual(result, { ok: false, reason: "not_allowed" });
});