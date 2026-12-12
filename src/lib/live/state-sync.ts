import type { LiveStatePayload } from "./types";

export const LIVE_STATE_RESYNC_MS = 3_000;

export function shouldResyncLiveState(lastSyncAt: number, now: number): boolean {
  return now - lastSyncAt >= LIVE_STATE_RESYNC_MS;
}

export function normalizeLiveSnapshotPath(
  snapshot: LiveStatePayload,
  pathIsUsable: boolean,
): LiveStatePayload {
  return snapshot.path !== null && !pathIsUsable
    ? { ...snapshot, path: null }
    : snapshot;
}

export function acceptLiveSnapshot(
  snapshot: LiveStatePayload,
  currentSequence: number,
  pathIsUsable: boolean,
): LiveStatePayload | null {
  if (snapshot.seq <= currentSequence) return null;
  return normalizeLiveSnapshotPath(snapshot, pathIsUsable);
}