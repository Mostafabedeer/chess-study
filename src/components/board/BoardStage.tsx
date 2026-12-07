"use client";

import { lazy, Suspense, type ReactNode } from "react";
import type { AdvantageScore } from "@/src/lib/chess/annotations";

const EvaluationBar = lazy(
  () => import("@/src/components/board/EvaluationBar"),
);

export default function BoardStage({
  children,
  orientation,
  evaluation,
}: {
  children: ReactNode;
  orientation: "white" | "black";
  evaluation?: AdvantageScore | null;
}) {
  return (
    <div className="chess-board-stage">
      {evaluation && (
        <Suspense fallback={null}>
          <EvaluationBar score={evaluation} orientation={orientation} />
        </Suspense>
      )}
      {children}
    </div>
  );
}