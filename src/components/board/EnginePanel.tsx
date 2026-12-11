"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { EngineLine, StockfishEngine } from "@/src/lib/chess/engine";
import { getAdvantageLabel } from "@/src/lib/chess/annotations";

export default function EnginePanel({
  fen,
  enabled,
  onEnabledChange,
  onPrimaryLineChange,
}: {
  fen: string;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  onPrimaryLineChange?: (line: EngineLine | null) => void;
}) {
  const [multiPv, setMultiPv] = useState(3);
  const [depth, setDepth] = useState(20);
  const analysisKey = `${enabled}:${fen}:${multiPv}:${depth}`;
  const [analysis, setAnalysis] = useState<{
    key: string;
    line: EngineLine | null;
  } | null>(null);
  const primaryLine = analysis?.key === analysisKey ? analysis.line : null;
  const handlePrimaryLineChange = useCallback(
    (line: EngineLine | null) => {
      setAnalysis({ key: analysisKey, line });
      onPrimaryLineChange?.(line);
    },
    [analysisKey, onPrimaryLineChange],
  );

  return (
    <section className="flex h-[22rem] flex-col rounded-xl border border-border bg-panel p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-text">Engine</h2>
          <p className="mt-1 text-xs text-text-muted">Hidden from students</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => onEnabledChange(!enabled)}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            enabled
              ? "bg-accent font-semibold text-accent-text"
              : "bg-panel-2 text-text-soft"
          }`}
        >
          <span>{enabled ? "On" : "Off"}</span>
          <span>{enabled ? "Coach only" : "Enable"}</span>
        </button>
      </div>

      <div className="mt-4 h-16">
        {enabled && primaryLine && (
          <div className="flex h-full items-center gap-3 rounded-lg bg-panel-2 px-3 py-2">
            <strong className="font-mono text-2xl font-semibold text-text">
              {formatScore(primaryLine.score)}
            </strong>
            <div className="min-w-0">
              <p className="text-xs font-medium text-text-soft">
                Stockfish · depth {primaryLine.depth}
              </p>
              <p className="text-xs text-text-muted">
                {getAdvantageLabel(primaryLine.score)}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-xs text-text-muted">
          Lines
          <select
            value={multiPv}
            onChange={(event) => setMultiPv(Number(event.target.value))}
            disabled={!enabled}
            className={controlClass}
          >
            {[1, 2, 3].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-text-muted">
          Depth
          <select
            value={depth}
            onChange={(event) => setDepth(Number(event.target.value))}
            disabled={!enabled}
            className={controlClass}
          >
            {[10, 15, 20, 25, 30, 35, 40].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 h-14 min-w-0">
        {enabled && (
          <EngineAnalysis
            fen={fen}
            multiPv={multiPv}
            depth={depth}
            onPrimaryLineChange={handlePrimaryLineChange}
          />
        )}
      </div>
    </section>
  );
}

function EngineAnalysis({
  fen,
  multiPv,
  depth,
  onPrimaryLineChange,
}: {
  fen: string;
  multiPv: number;
  depth: number;
  onPrimaryLineChange?: (line: EngineLine | null) => void;
}) {
  const engineRef = useRef<StockfishEngine | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState<{
    key: string;
    lines: EngineLine[];
  } | null>(null);
  const analysisKey = `${fen}:${multiPv}:${depth}`;
  const activeAnalysisKey = useRef<string | null>(null);
  const lines = analysis?.key === analysisKey ? analysis.lines : [];
  const primaryLine = lines.find((line) => line.multipv === 1) ?? null;

  useEffect(() => {
    onPrimaryLineChange?.(primaryLine);
  }, [onPrimaryLineChange, primaryLine]);

  useEffect(() => {
    return () => onPrimaryLineChange?.(null);
  }, [onPrimaryLineChange]);

  useEffect(() => {
    let cancelled = false;
    let engine: StockfishEngine | null = null;

    void import("@/src/lib/chess/engine")
      .then(async ({ createStockfishEngine }) => {
        if (cancelled) return;
        setError("");
        engine = createStockfishEngine(
          (nextLines) => {
            const key = activeAnalysisKey.current;
            if (key) setAnalysis({ key, lines: nextLines });
          },
          (reason) => {
            if (!cancelled) {
              engine?.destroy();
              if (engineRef.current === engine) engineRef.current = null;
              setReady(false);
              setError(reason);
            }
          },
        );
        engineRef.current = engine;
        await engine.start();
        if (cancelled) {
          engine.destroy();
          return;
        }
        setReady(true);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        const reason =
          cause instanceof Error ? cause.message : "The engine could not start.";
        engine?.destroy();
        if (engineRef.current === engine) engineRef.current = null;
        setError(reason);
      });

    return () => {
      cancelled = true;
      if (engine) {
        engine.stop();
        engine.destroy();
      }
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timeout = window.setTimeout(() => {
      const engine = engineRef.current;
      if (!engine) return;
      try {
        engine.setPosition(fen);
        activeAnalysisKey.current = analysisKey;
        engine.analyse({ multiPv, depth });
      } catch (cause) {
        setError(
          cause instanceof Error ? cause.message : "Could not analyse position.",
        );
      }
    }, 150);
    return () => window.clearTimeout(timeout);
  }, [analysisKey, depth, fen, multiPv, ready]);

  return (
    <div className="relative h-full min-w-0 overflow-hidden">
      {!ready && !error && (
        <p role="status" className="absolute inset-x-0 top-0 truncate text-xs text-text-muted">
          Starting engine...
        </p>
      )}
      {error && (
        <p
          role="alert"
          title={`Engine unavailable: ${error}`}
          className="absolute inset-x-0 top-0 truncate text-xs text-text"
        >
          Engine unavailable: {error}
        </p>
      )}
      {ready && !error && lines.length === 0 && (
        <p role="status" className="absolute inset-x-0 top-0 truncate text-xs text-text-muted">
          Analysing position...
        </p>
      )}
      <div className="h-full min-w-0 space-y-1 overflow-y-auto">
        {lines.map((line) => (
          <div
            key={line.multipv}
            className="flex min-w-0 items-center gap-2 whitespace-nowrap text-xs text-text-soft"
          >
            <span className="shrink-0 font-mono font-semibold text-text">
              {formatScore(line.score)}
            </span>
            <span
              title={line.principalVariation}
              className="min-w-0 flex-1 truncate font-mono text-[10px]"
            >
              {formatPrincipalVariation(line.principalVariation)}
            </span>
            <span className="shrink-0 text-[10px] text-text-muted">
              d{line.depth}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const controlClass =
  "min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";

function formatScore(score: EngineLine["score"]): string {
  if (score.type === "mate") {
    return score.value > 0
      ? `M${score.value}`
      : `-M${Math.abs(score.value)}`;
  }
  const pawns = score.value / 100;
  return `${pawns > 0 ? "+" : ""}${pawns.toFixed(1)}`;
}

function formatPrincipalVariation(principalVariation: string): string {
  const moves: string[] = [];
  let moveNumber = "";

  for (const token of principalVariation.trim().split(/\s+/)) {
    if (moves.length === 8) break;
    if (/^\d+\.(?:\.\.)?$/.test(token)) {
      if (moves.length === 0) moveNumber = token;
      continue;
    }
    moves.push(`${moveNumber}${token}`);
    moveNumber = "";
  }

  return moves.join(" ");
}
