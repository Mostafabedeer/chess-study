export const LIVE_STATE_RESYNC_MS = 3_000;

export function shouldResyncLiveState(lastSyncAt: number, now: number): boolean {
  return now - lastSyncAt >= LIVE_STATE_RESYNC_MS;
}