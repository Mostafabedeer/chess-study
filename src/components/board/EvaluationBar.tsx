"use client";

import {
  getAdvantageLabel,
  getWhiteWinPercentage,
  type AdvantageScore,
} from "@/src/lib/chess/annotations";

export default function EvaluationBar({
  score,
  orientation,
}: {
  score: AdvantageScore;
  orientation: "white" | "black";
}) {
  const whitePercent = getWhiteWinPercentage(score);
  const whiteIsWinning = whitePercent > 50;
  const scoreLabel = formatScore(score);
  const position =
    whitePercent === 50
      ? 50
      : whiteIsWinning
        ? orientation === "white"
          ? 100 - whitePercent / 2
          : whitePercent / 2
        : orientation === "white"
          ? (100 - whitePercent) / 2
          : 50 + whitePercent / 2;

  return (
    <div
      className={`evaluation-bar evaluation-bar-${orientation}`}
      role="img"
      aria-label={`Evaluation ${scoreLabel}. ${getAdvantageLabel(score)}. White winning chance ${whitePercent.toFixed(1)} percent.`}
    >
      <div className="evaluation-bar-track">
        <div
          className="evaluation-bar-white"
          style={{
            height: `${whitePercent}%`,
            [orientation === "white" ? "bottom" : "top"]: 0,
          }}
        />
        <div className="evaluation-bar-middle" />
        <span
          className={`evaluation-bar-score ${whiteIsWinning ? "evaluation-bar-score-white" : "evaluation-bar-score-black"}`}
          style={{ top: `${position}%` }}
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