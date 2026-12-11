"use client";

import {
  getAdvantageLabel,
  getWhiteWinPercentage,
  type AdvantageScore,
} from "@/src/lib/chess/annotations";

export default function EvaluationBar({
  score,
}: {
  score: AdvantageScore | null;
}) {
  const whitePercent = score ? getWhiteWinPercentage(score) : 50;
  const whiteIsWinning = whitePercent > 50;
  const scoreLabel = score ? formatScore(score) : "...";
  const scoreClass = !score
    ? "evaluation-bar-score-neutral"
    : whiteIsWinning
      ? "evaluation-bar-score-white"
      : "evaluation-bar-score-black";

  return (
    <div
      className="evaluation-bar"
      role="img"
      aria-label={
        score
          ? `Evaluation ${scoreLabel}. ${getAdvantageLabel(score)}. White winning chance ${whitePercent.toFixed(1)} percent.`
          : "Engine evaluation pending."
      }
    >
      <div className="evaluation-bar-track">
        <div
          className="evaluation-bar-white"
          style={{ height: `${whitePercent}%`, bottom: 0 }}
        />
        <div className="evaluation-bar-middle" />
        <span
          className={`evaluation-bar-score ${scoreClass}`}
          style={{ top: "50%" }}
        >
          {scoreLabel}
        </span>
      </div>
    </div>
  );
}

function formatScore(score: AdvantageScore): string {
  if (score.type === "mate") {
    return score.value > 0
      ? `M${score.value}`
      : `-M${Math.abs(score.value)}`;
  }
  const pawns = score.value / 100;
  return `${pawns > 0 ? "+" : ""}${pawns.toFixed(1)}`;
}