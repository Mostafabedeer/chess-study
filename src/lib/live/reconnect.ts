export function getLiveReconnectDelay(attempt: number): number {
  const exponent = Math.max(0, Math.floor(attempt) - 1);
  return Math.min(1_000 * 2 ** exponent, 30_000);
}

export function shouldReconnectLiveChannel(status: string): boolean {
  return status === "CLOSED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT";
}