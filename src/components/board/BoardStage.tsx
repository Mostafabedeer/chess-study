"use client";

import type { ReactNode } from "react";
import type { AdvantageScore } from "@/src/lib/chess/annotations";
import EvaluationBar from "@/src/components/board/EvaluationBar";

export default function BoardStage({
  children,
  evaluation,
  showEvaluationBar = false,
  reserveEvaluationSpace = false,
}: {
  children: ReactNode;
  evaluation?: AdvantageScore | null;
  showEvaluationBar?: boolean;
  reserveEvaluationSpace?: boolean;
}) {
  return (
    <div
      className={`chess-board-stage${reserveEvaluationSpace ? " chess-board-stage-with-evaluation-space" : ""}`}
    >
      <div className="chess-board-stage-content">
        {showEvaluationBar && (
          <EvaluationBar score={evaluation ?? null} />
        )}
        {children}
      </div>
    </div>
  );
}