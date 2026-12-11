"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { PieceSymbol, Square } from "chess.js";
import ChessBoard from "@/src/components/board/ChessBoard";
import EnginePanel from "@/src/components/board/EnginePanel";

import BoardStage from "@/src/components/board/BoardStage";
import MoveList from "@/src/components/board/MoveList";
import { getPgnNodeShapes } from "@/src/components/board/annotation-shapes";

import GamePlayerLabel from "@/src/components/coach/games/GamePlayerLabel";
import {
  formatPgnClock,
  getClockSnapshotAtPath,
  getNextPath,
  getNodeForPath,
  getPreviousPath,
  parsePgn,
  type PgnPath,
} from "@/src/lib/chess/pgn";
import { getLegalDestinations, playEditorMove } from "@/src/lib/chess/editor";
import { getMoveQualitySymbol } from "@/src/lib/chess/annotations";
import type { EngineLine } from "@/src/lib/chess/engine";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import "./../session-mode.css";

export default function GameSessionMode({
  gameId,
  pgn,
  white,
  whiteElo,
  black,
  blackElo,
  event,
  opening,
  eco,
  date,
  result,
}: {
  gameId: string;
  pgn: string;
  white: string | null;
  whiteElo: number | null;
  black: string | null;
  blackElo: number | null;
  event: string | null;
  opening: string | null;
  eco: string | null;
  date: string | null;
  result: string | null;
}) {
  const parsed = useMemo(() => parsePgn(pgn), [pgn]);

  const [tree, setTree] = useState(parsed.ok ? parsed.tree : null);
  const [currentPath, setCurrentPath] = useState<PgnPath | null>(null);
  const [orientation, setOrientation] = useState<"white" | "black">("white");
  const [engineEnabled, setEngineEnabled] = useState(false);
  const [evaluation, setEvaluation] = useState<EngineLine | null>(null);
  const [promotion, setPromotion] = useState<{
    from: Square;
    to: Square;
    choices: PieceSymbol[];
  } | null>(null);
  const [hasAnalysis, setHasAnalysis] = useState(false);

  const currentNode =
    currentPath && tree ? getNodeForPath(tree, currentPath) : null;
  const nextPath = useMemo(
    () =>
      currentPath === null || !tree
        ? tree?.moves.length
          ? [0]
          : null
        : getNextPath(tree, currentPath),
    [currentPath, tree],
  );
  const lastPath = useMemo(
    () => (tree && tree.moves.length > 0 ? [tree.moves.length - 1] : null),
    [tree],
  );
  const legalDests = useMemo(
    () => (tree ? getLegalDestinations(tree, currentPath) : new Map()),
    [currentPath, tree],
  );
  const movePrevious = useCallback(() => {
    if (tree && currentPath) {
      setCurrentPath(getPreviousPath(tree, currentPath));
    }
  }, [currentPath, tree]);
  const moveNext = useCallback(() => {
    if (currentPath === null) {
      setCurrentPath(nextPath);
    } else if (tree) {
      setCurrentPath(getNextPath(tree, currentPath));
    }
  }, [currentPath, nextPath, tree]);

  const applyMove = useCallback(
    (from: Square, to: Square, promotionPiece?: PieceSymbol) => {
      if (!tree) return false;
      const result = playEditorMove(
        tree,
        currentPath,
        from,
        to,
        promotionPiece,
      );
      if (result.kind === "promotion") {
        setPromotion({ from, to, choices: result.choices });
        return false;
      }
      if (result.kind === "unchanged") return false;
      if (result.tree !== tree) {
        setTree(result.tree);
        setHasAnalysis(true);
      }
      setCurrentPath(result.path);
      setPromotion(null);
      return true;
    },
    [currentPath, tree],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest(
          "button, input, textarea, select, [contenteditable=true]",
        )
      ) {
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        movePrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        moveNext();
      } else if (event.key === "Home") {
        event.preventDefault();
        setCurrentPath(null);
      } else if (event.key === "End" && lastPath) {
        event.preventDefault();
        setCurrentPath(lastPath);
      } else if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        setOrientation((current) => (current === "white" ? "black" : "white"));
      } else if (event.key.toLowerCase() === "e") {
        event.preventDefault();
        setEngineEnabled((enabled) => !enabled);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lastPath, moveNext, movePrevious]);

  function resetAnalysis() {
    if (!parsed.ok) return;
    setTree(parsed.tree);
    setCurrentPath(null);
    setHasAnalysis(false);
    setPromotion(null);
  }

  if (!parsed.ok || !tree) {
    return (
      <main className='session-page'>
        <p
          role='alert'
          className='m-6 rounded-xl border border-error-border bg-error-bg p-5 text-text'
        >
          {parsed.ok ? "Could not load this game." : parsed.error}
        </p>
      </main>
    );
  }

  const clocks = getClockSnapshotAtPath(tree, currentPath);
  const gameTitle = `${white || "Unknown"} vs ${black || "Unknown"}`;

  return (
    <main className='session-page'>
      <header className='session-header'>
        <div className='session-header-content'>
          <Breadcrumbs
            className='session-breadcrumbs'
            items={[
              { label: "Games", href: "/games" },
              { label: gameTitle, href: `/games/${gameId}` },
              { label: "Session" },
            ]}
          />
          <div className='session-header-title'>
            <h1 className='truncate text-2xl font-medium'>Session</h1>
            <p className='truncate text-sm text-text-muted'>{gameTitle}</p>
          </div>
        </div>
        <div className='flex shrink-0 items-center gap-2'>
          <button
            type='button'
            aria-label={`Flip board. Current orientation: ${orientation}`}
            onClick={() =>
              setOrientation((current) =>
                current === "white" ? "black" : "white",
              )
            }
            className={`${sessionButton} hidden lg:inline-flex`}
          >
            Flip board
          </button>
          <Link
            href={`/games/${gameId}`}
            className='inline-flex min-h-11 shrink-0 items-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent'
          >
            Exit session
          </Link>
        </div>
      </header>

      <div className='session-main'>
        <div className='session-workspace session-game-workspace'>
          <section className='session-board-main session-board session-game-board'>
            <div className='mb-3'>
              <GamePlayerLabel
                name={black}
                elo={blackElo}
                color='black'
                clock={formatPgnClock(clocks.black)}
              />
            </div>

            <BoardStage
              evaluation={evaluation?.score}
              showEvaluationBar={engineEnabled}
              reserveEvaluationSpace
            >
              <ChessBoard
                fen={currentNode?.fen ?? tree.initialFen}
                orientation={orientation}
                lastMove={
                  currentNode ? [currentNode.from, currentNode.to] : null
                }
                annotationSquare={currentNode?.to}
                moveAnnotation={getMoveQualitySymbol(currentNode?.nags)}
                shapes={getPgnNodeShapes(currentNode)}
                drawing='temporary'
                positionKey={currentPath?.join('.') ?? 'start'}
                symbolsHostId='board-symbol-tools'
                showSymbols
                moveNags={currentNode?.nags ?? []}
                legalDests={legalDests}
                onMove={applyMove}
                viewOnly={false}
              />
            </BoardStage>
            <div className='mt-3'>
              <GamePlayerLabel
                name={white}
                elo={whiteElo}
                color='white'
                clock={formatPgnClock(clocks.white)}
              />
            </div>
            {promotion && (
              <div
                role='group'
                aria-label='Choose promotion piece'
                className='mt-3 flex justify-center gap-2'
              >
                {promotion.choices.map((piece) => (
                  <button
                    key={piece}
                    type='button'
                    aria-label={`Promote to ${piece.toUpperCase()}`}
                    onClick={() =>
                      applyMove(promotion.from, promotion.to, piece)
                    }
                    className={sessionButton}
                  >
                    {piece.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
            <div className='session-board-controls flex flex-wrap justify-center gap-3 lg:hidden'>
              <nav
                aria-label='Move navigation'
                className='session-move-navigation justify-center gap-3'
              >
                <button
                  type='button'
                  aria-label='First move'
                  disabled={!currentPath}
                  onClick={() => setCurrentPath(null)}
                  className={sessionButton}
                >
                  |&lt;
                </button>
                <button
                  type='button'
                  aria-label='Previous move'
                  disabled={!currentPath}
                  onClick={movePrevious}
                  className={sessionButton}
                >
                  &lt;
                </button>
                <button
                  type='button'
                  aria-label='Next move'
                  disabled={!nextPath}
                  onClick={moveNext}
                  className={`${sessionButton} bg-accent font-semibold text-accent-text`}
                >
                  &gt;
                </button>
                <button
                  type='button'
                  aria-label='Last move'
                  disabled={!lastPath}
                  onClick={() => lastPath && setCurrentPath(lastPath)}
                  className={sessionButton}
                >
                  &gt;|
                </button>
              </nav>
              <button
                type='button'
                aria-label={`Flip board. Current orientation: ${orientation}`}
                onClick={() =>
                  setOrientation((current) =>
                    current === 'white' ? 'black' : 'white',
                  )
                }
                className={sessionButton}
              >
                Flip board
              </button>
            </div>
            {hasAnalysis && (
              <div className='mt-4 rounded-xl border border-accent bg-panel p-4'>
                <p role='status' className='text-sm text-text-soft'>
                  Temporary analysis line — not saved to the game.
                </p>
                <button
                  type='button'
                  onClick={resetAnalysis}
                  className={`${sessionButton} mt-3`}
                >
                  Reset to game
                </button>
              </div>
            )}
          </section>
          <aside className='session-side'>
            <div id='board-symbol-tools' className='chess-board-symbol-host' />
            <section className='ui-card p-4'>
              <h2 className='text-sm font-semibold'>Game details</h2>
              <dl className='mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm'>
                <dt className='text-text-muted'>Result</dt>
                <dd className='text-text-soft'>{formatResult(result)}</dd>
                <dt className='text-text-muted'>Opening</dt>
                <dd className='text-text-soft'>
                  {opening || "Unknown"}
                  {eco ? ` (${eco})` : ""}
                </dd>
                <dt className='text-text-muted'>Event</dt>
                <dd className='break-words text-text-soft'>{event || "—"}</dd>
                <dt className='text-text-muted'>Date</dt>
                <dd className='text-text-soft'>{date || "Unknown"}</dd>
              </dl>
              <Link
                href={`/games/${gameId}`}
                className='mt-4 inline-flex min-h-11 items-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent'
              >
                Game details
              </Link>
            </section>
            <EnginePanel
              fen={currentNode?.fen ?? tree.initialFen}
              enabled={engineEnabled}
              onEnabledChange={setEngineEnabled}
              onPrimaryLineChange={setEvaluation}
              primaryLine={evaluation}
            />
            <section aria-label='Move list'>
              <MoveList
                tree={tree}
                currentPath={currentPath}
                onSelect={setCurrentPath}
              />
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function formatResult(result: string | null): string {
  if (result === "1-0") return "White won";
  if (result === "0-1") return "Black won";
  if (result === "1/2-1/2") return "Draw";
  if (result === "*") return "Unfinished";
  return result || "Unknown";
}

const sessionButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
