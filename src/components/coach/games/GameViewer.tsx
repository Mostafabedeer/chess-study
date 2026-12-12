"use client";

import { useCallback, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  formatPgnClock,
  getClockSnapshotAtPath,
  type PgnClockSnapshot,
  type PgnNode,
  type PgnPath,
} from "@/src/lib/chess/pgn";
import { parsePgn } from "@/src/lib/chess/pgn";
import EnginePanel from "@/src/components/board/EnginePanel";
import PgnViewer from "@/src/components/board/PgnViewer";
import GamePlayerLabel from "@/src/components/coach/games/GamePlayerLabel";
import type { EngineLine } from "@/src/lib/chess/engine";

export default function GameViewer({
  pgn,
  white,
  whiteElo,
  black,
  blackElo,
  contextPanel,
}: {
  pgn: string;
  white: string | null;
  whiteElo: number | null;
  black: string | null;
  blackElo: number | null;
  contextPanel: ReactNode;
}) {
  const parsed = useMemo(() => parsePgn(pgn), [pgn]);
  const [fen, setFen] = useState(() => (parsed.ok ? parsed.tree.initialFen : ""));
  const [clocks, setClocks] = useState<PgnClockSnapshot>({
    white: null,
    black: null,
  });
  const [engineEnabled, setEngineEnabled] = useState(false);
  const [evaluation, setEvaluation] = useState<EngineLine | null>(null);
  const handleMoveSelected = useCallback(
    (node: PgnNode | null, path: PgnPath | null) => {
      if (!parsed.ok) return;
      setFen(node?.fen ?? parsed.tree.initialFen);
      setClocks(getClockSnapshotAtPath(parsed.tree, path));
    },
    [parsed],
  );

  if (!parsed.ok) {
    return (
      <p role="alert" className="rounded-xl border border-error-border bg-error-bg p-5 text-text">
        {parsed.error}
      </p>
    );
  }

  return (
    <PgnViewer
      pgn={pgn}
      evaluation={engineEnabled ? evaluation : null}
      evaluationEnabled={engineEnabled}
      reserveEvaluationSpace={engineEnabled}
      onMoveSelected={handleMoveSelected}
      contextPanel={contextPanel}
      contextInAside
      boardHeader={
        <GamePlayerLabel
          name={black}
          elo={blackElo}
          color="black"
          clock={formatPgnClock(clocks.black)}
        />
      }
      boardFooter={
        <GamePlayerLabel
          name={white}
          elo={whiteElo}
          color="white"
          clock={formatPgnClock(clocks.white)}
        />
      }
      asidePanel={
        <EnginePanel
          fen={fen || parsed.tree.initialFen}
          enabled={engineEnabled}
          onEnabledChange={setEngineEnabled}
          onPrimaryLineChange={setEvaluation}
          primaryLine={evaluation}
        />
      }
      navigationMobileOnly
      showSymbols
      showMoveComment={false}
    />
  );
}
