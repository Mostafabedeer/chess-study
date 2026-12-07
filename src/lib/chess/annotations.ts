export type MoveQualitySymbol = "!" | "?" | "!!" | "??" | "!?" | "?!";

export type AdvantageScore =
  | { type: "cp"; value: number }
  | { type: "mate"; value: number };

export const MOVE_QUALITY_ANNOTATIONS = [
  { symbol: "!", nag: 1 },
  { symbol: "?", nag: 2 },
  { symbol: "!!", nag: 3 },
  { symbol: "??", nag: 4 },
  { symbol: "!?", nag: 5 },
  { symbol: "?!", nag: 6 },
] as const;

export const POSITION_ANNOTATIONS = [
  { symbol: "=", nag: 10 },
  { symbol: "+=", nag: 14 },
  { symbol: "=+", nag: 15 },
  { symbol: "±", nag: 16 },
  { symbol: "∓", nag: 17 },
] as const;

const NAG_SYMBOLS: Record<number, string> = Object.fromEntries(
  [...MOVE_QUALITY_ANNOTATIONS, ...POSITION_ANNOTATIONS].map(
    ({ nag, symbol }) => [nag, symbol],
  ),
);

export const MOVE_QUALITY_COLOR_TOKENS: Record<
  MoveQualitySymbol,
  { background: string; text: string }
> = {
  "??": { background: "move-quality-blunder", text: "move-quality-blunder-text" },
  "?": { background: "move-quality-mistake", text: "move-quality-mistake-text" },
  "?!": { background: "move-quality-inaccuracy", text: "move-quality-inaccuracy-text" },
  "!?": { background: "move-quality-dubious", text: "move-quality-dubious-text" },
  "!": { background: "move-quality-good", text: "move-quality-good-text" },
  "!!": { background: "move-quality-brilliant", text: "move-quality-brilliant-text" },
};

const QUALITY_NAGS = new Set<number>(
  MOVE_QUALITY_ANNOTATIONS.map(({ nag }) => nag),
);

export function nagToSymbol(nag: number): string {
  return NAG_SYMBOLS[nag] ?? `$${nag}`;
}

export function getMoveQualitySymbol(
  nags: readonly number[] | null | undefined,
): MoveQualitySymbol | null {
  const qualityNag = nags?.find((nag) => QUALITY_NAGS.has(nag));
  if (qualityNag === undefined) return null;
  return nagToSymbol(qualityNag) as MoveQualitySymbol;
}

export function getWhiteWinPercentage(score: AdvantageScore): number {
  if (score.type === "mate") return score.value > 0 ? 100 : 0;
  const centipawns = Number.isFinite(score.value) ? score.value : 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * centipawns)) - 1);
}

export function getAdvantageLabel(score: AdvantageScore): string {
  if (score.type === "mate") {
    return score.value > 0 ? "White is winning" : "Black is winning";
  }

  const pawns = Math.abs(score.value / 100);
  if (pawns <= 0.3) return "Equal";
  const side = score.value > 0 ? "White" : "Black";
  if (pawns > 2) return `${side} is winning`;
  if (pawns > 1) return `${side} is clearly better`;
  return `${side} is slightly better`;
}