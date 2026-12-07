"use client";

import { useCallback, useMemo, useState } from "react";
import type { PgnNode } from "@/src/lib/chess/pgn";
import { parsePgn } from "@/src/lib/chess/pgn";
import EnginePanel from "@/src/components/board/EnginePanel";
import PgnViewer from "@/src/components/board/PgnViewer";

export default function GameViewer({
  pgn,
  white,
  whiteElo,
  black,
  blackElo,
}: {
  pgn: string;
  white: string | null;
  whiteElo: number | null;
  black: string | null;
  blackElo: number | null;
}) {
  const parsed = useMemo(() => parsePgn(pgn), [pgn]);
  const [fen, setFen] = useState(() => (parsed.ok ? parsed.tree.initialFen : ""));
  const [engineEnabled, setEngineEnabled] = useState(false);
  const handleMoveSelected = useCallback(
    (node: PgnNode | null) => {
      if (parsed.ok) setFen(node?.fen ?? parsed.tree.initialFen);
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
    <section className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-border bg-panel px-4 py-3">
        <span className="min-w-0 truncate font-medium">{black || "Unknown"}</span>
        <span className="shrink-0 text-sm text-text-muted">
          {blackElo ? `(${blackElo})` : ""}
        </span>
      </div>
      <PgnViewer pgn={pgn} onMoveSelected={handleMoveSelected} />
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-border bg-panel px-4 py-3">
        <span className="min-w-0 truncate font-medium">{white || "Unknown"}</span>
        <span className="shrink-0 text-sm text-text-muted">
          {whiteElo ? `(${whiteElo})` : ""}
        </span>
      </div>
      <div className="mt-4">
        <EnginePanel
          fen={fen || parsed.tree.initialFen}
          enabled={engineEnabled}
          onEnabledChange={setEngineEnabled}
        />
      </div>
    </section>
  );
}
