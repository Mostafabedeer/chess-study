export const MIN_ENGINE_DISPLAY_DEPTH = 8;
export const ENGINE_DISPLAY_INTERVAL_MS = 150;

export function getDisplayableEngineLines<T extends { depth: number }>(
  lines: T[],
): T[] {
  return lines.filter((line) => line.depth >= MIN_ENGINE_DISPLAY_DEPTH);
}

export function getEngineDisplayDelay(
  lastPublishedAt: number | null,
  now: number,
): number {
  if (lastPublishedAt === null) return 0;
  return Math.max(
    0,
    ENGINE_DISPLAY_INTERVAL_MS - (now - lastPublishedAt),
  );
}