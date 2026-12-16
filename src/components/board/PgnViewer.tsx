"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { BoardShape } from "@/src/lib/board/board";
import ChessBoard from "@/src/components/board/ChessBoard";
import MoveList from "@/src/components/board/MoveList";
import BoardStage from "@/src/components/board/BoardStage";
import {
  getPgnNodeShapes,
  getPgnRootShapes,
} from "@/src/components/board/annotation-shapes";
import "./pgn-viewer.css";
import {
  getMainLine,
  getNextPath,
  getNodeForPath,
  getPreviousPath,
  parsePgn,
  type PgnNode,
  type PgnPath,
  type PgnTree,
} from "@/src/lib/chess/pgn";
import { getMoveQualitySymbol } from "@/src/lib/chess/annotations";
import type { EngineLine } from "@/src/lib/chess/engine";

export interface PgnViewerProps {
  pgn: string;
  orientation?: "white" | "black";
  shapes?: BoardShape[];
  onMoveSelected?: (node: PgnNode | null, path: PgnPath | null) => void;
  commentPanel?: ReactNode;
  contextPanel?: ReactNode;
  contextInAside?: boolean;
  boardHeader?: ReactNode;
  boardFooter?: ReactNode;
  asidePanel?: ReactNode;
  evaluation?: EngineLine | null;
  evaluationEnabled?: boolean;
  reserveEvaluationSpace?: boolean;
  showSymbols?: boolean;
  showNavigation?: boolean;
  navigationMobileOnly?: boolean;
  showMoveComment?: boolean;
  selectFirstMove?: boolean;
}

export default function PgnViewer({
  pgn,
  orientation = "white",
  shapes,
  onMoveSelected,
  commentPanel,
  contextPanel,
  contextInAside = false,
  boardHeader,
  boardFooter,
  asidePanel,
  evaluation,
  evaluationEnabled = false,
  reserveEvaluationSpace = false,
  showSymbols = false,
  showNavigation = true,
  navigationMobileOnly = false,
  showMoveComment = true,
  selectFirstMove = false,
}: PgnViewerProps) {
  const parsed = useMemo(() => parsePgn(pgn), [pgn]);

  if (!parsed.ok) {
    return (
      <div
        role='alert'
        className='rounded-xl border border-error-border bg-error-bg p-5 text-text'
      >
        {parsed.error}
      </div>
    );
  }

  return (
    <PgnViewerContent
      key={pgn}
      tree={parsed.tree}
      orientation={orientation}
      shapes={shapes}
      onMoveSelected={onMoveSelected}
      commentPanel={commentPanel}
      contextPanel={contextPanel}
      contextInAside={contextInAside}
      boardHeader={boardHeader}
      boardFooter={boardFooter}
      asidePanel={asidePanel}
      evaluation={evaluation}
      evaluationEnabled={evaluationEnabled}
      reserveEvaluationSpace={reserveEvaluationSpace}
      showSymbols={showSymbols}
      showNavigation={showNavigation}
      navigationMobileOnly={navigationMobileOnly}
      showMoveComment={showMoveComment}
      selectFirstMove={selectFirstMove}
    />
  );
}

function PgnViewerContent({
  tree,
  orientation,
  shapes,
  onMoveSelected,
  commentPanel,
  contextPanel,
  contextInAside,
  boardHeader,
  boardFooter,
  asidePanel,
  evaluation,
  evaluationEnabled,
  reserveEvaluationSpace,
  showSymbols,
  showNavigation,
  navigationMobileOnly,
  showMoveComment,
  selectFirstMove,
}: {
  tree: PgnTree;
  orientation: "white" | "black";
  shapes?: BoardShape[];
  onMoveSelected?: (node: PgnNode | null, path: PgnPath | null) => void;
  commentPanel?: ReactNode;
  contextPanel?: ReactNode;
  contextInAside: boolean;
  boardHeader?: ReactNode;
  boardFooter?: ReactNode;
  asidePanel?: ReactNode;
  evaluation?: EngineLine | null;
  evaluationEnabled: boolean;
  reserveEvaluationSpace: boolean;
  showSymbols: boolean;
  showNavigation: boolean;
  navigationMobileOnly: boolean;
  showMoveComment: boolean;
  selectFirstMove: boolean;
}) {
  const [currentPath, setCurrentPath] = useState<PgnPath | null>(() =>
    selectFirstMove && tree.moves.length > 0 ? [0] : null,
  );
  const mainLine = getMainLine(tree);
  const currentNode =
    currentPath === null ? null : getNodeForPath(tree, currentPath);
  const selectedNode = currentNode ?? null;
  const firstPath = tree.moves.length > 0 ? [0] : null;
  const lastMainLinePath = mainLine.length > 0 ? [mainLine.length - 1] : null;
  const nextPath =
    currentPath === null ? firstPath : getNextPath(tree, currentPath);
  const isAtLastMainLineMove =
    currentPath !== null &&
    lastMainLinePath !== null &&
    currentPath.length === 1 &&
    currentPath[0] === lastMainLinePath[0];

  const moveNext = useCallback(() => {
    if (currentPath === null) {
      if (tree.moves.length > 0) setCurrentPath([0]);
      return;
    }
    const next = getNextPath(tree, currentPath);
    if (next) setCurrentPath(next);
  }, [currentPath, tree]);

  const movePrevious = useCallback(() => {
    if (currentPath === null) return;
    setCurrentPath(getPreviousPath(tree, currentPath));
  }, [currentPath, tree]);

  const moveToVariation = useCallback(
    (direction: "up" | "down") => {
      if (currentPath === null) return;
      const node = getNodeForPath(tree, currentPath);
      if (!node) return;

      if (direction === "down" && node.variations.length > 0) {
        setCurrentPath([...currentPath, 0, 0]);
      } else if (direction === "up" && currentPath.length >= 3) {
        setCurrentPath([
          ...currentPath.slice(0, -3),
          currentPath[currentPath.length - 3],
        ]);
      }
    },
    [currentPath, tree],
  );

  useEffect(() => {
    onMoveSelected?.(selectedNode, currentPath);
  }, [currentPath, onMoveSelected, selectedNode]);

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

      switch (event.key) {
        case "ArrowLeft":
          event.preventDefault();
          movePrevious();
          break;
        case "ArrowRight":
          event.preventDefault();
          moveNext();
          break;
        case "ArrowUp":
          event.preventDefault();
          moveToVariation("up");
          break;
        case "ArrowDown":
          event.preventDefault();
          moveToVariation("down");
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [moveNext, movePrevious, moveToVariation]);

  return (
    <div
      className={`pgn-viewer-layout${contextPanel && !contextInAside ? " pgn-viewer-layout-with-context" : ""}${contextInAside ? " pgn-viewer-layout-context-in-aside" : ""}${showNavigation ? "" : " pgn-viewer-layout-without-navigation"}${navigationMobileOnly ? " pgn-viewer-layout-with-mobile-navigation" : ""}`}
    >
      {contextPanel && !contextInAside && (
        <aside className='pgn-viewer-context'>{contextPanel}</aside>
      )}
      <div className='pgn-viewer-board'>
        {boardHeader}

        <BoardStage
          evaluation={evaluation?.score}
          showEvaluationBar={evaluationEnabled}
          reserveEvaluationSpace={reserveEvaluationSpace}
        >
          <ChessBoard
            fen={currentNode?.fen ?? tree.initialFen}
            orientation={orientation}
            bestMove={evaluationEnabled ? evaluation?.bestMove : null}
            lastMove={
              currentNode ? [currentNode.from, currentNode.to] : undefined
            }
            annotationSquare={currentNode?.to}
            moveAnnotation={getMoveQualitySymbol(currentNode?.nags)}
            shapes={[
              ...(shapes ?? []),
              ...(currentNode
                ? getPgnNodeShapes(currentNode)
                : getPgnRootShapes(tree)),
            ]}
            drawing='temporary'
            positionKey={currentPath?.join('.') ?? 'start'}
            symbolsHostId='board-symbol-tools'
            showSymbols={showSymbols}
            moveNags={currentNode?.nags ?? []}
            viewOnly
          />
        </BoardStage>
        {boardFooter}
      </div>

      {showNavigation && (
        <nav
          aria-label='Move navigation'
          className='pgn-viewer-navigation flex items-center justify-center gap-3'
        >
          <button
            type='button'
            aria-label='First move'
            onClick={() => setCurrentPath(null)}
            disabled={!currentPath}
            className='hidden h-11 min-w-11 rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 lg:inline-flex lg:items-center lg:justify-center'
          >
            |&lt;
          </button>
          <button
            type='button'
            aria-label='Previous move'
            onClick={movePrevious}
            disabled={!currentPath}
            className='h-12 flex-1 rounded-lg bg-panel-2 px-4 text-lg text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 lg:h-11 lg:flex-none'
          >
            <span className='lg:hidden'>&lt; Prev</span>
            <span className='hidden lg:inline'>&lt;</span>
          </button>
          <button
            type='button'
            aria-label='Next move'
            onClick={moveNext}
            disabled={!nextPath}
            className='h-12 flex-1 rounded-lg bg-accent px-4 text-lg font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent lg:h-11 lg:flex-none'
          >
            <span className='lg:hidden'>Next &gt;</span>
            <span className='hidden lg:inline'>&gt;</span>
          </button>
          <button
            type='button'
            aria-label='Last move'
            onClick={() => setCurrentPath(lastMainLinePath)}
            disabled={!lastMainLinePath || isAtLastMainLineMove}
            className='hidden h-11 min-w-11 rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 lg:inline-flex lg:items-center lg:justify-center'
          >
            &gt;|
          </button>
        </nav>
      )}

      <aside className='pgn-viewer-aside'>
        {contextPanel && contextInAside && (
          <div className='pgn-viewer-context-in-aside'>{contextPanel}</div>
        )}
        {showSymbols && (
          <div id='board-symbol-tools' className='chess-board-symbol-host' />
        )}
        {asidePanel}
        <section aria-label='Move list' className='pgn-viewer-move-list'>
          <MoveList
            tree={tree}
            currentPath={currentPath}
            onSelect={(path) => setCurrentPath(path)}
          />
        </section>
        {showMoveComment && (
          <section className='ui-card p-4 sm:p-5'>
            <h2 className='text-xs font-semibold uppercase tracking-wider text-text-muted'>
              {currentNode ? `Comment on ${currentNode.san}` : "Move comment"}
            </h2>
            <p className='mt-3 whitespace-pre-wrap text-[15px] leading-6 text-text-soft'>
              {currentNode?.comment ||
                (currentNode
                  ? "No comment for this move."
                  : "Select a move to see its comment.")}
            </p>
            {commentPanel}
          </section>
        )}
      </aside>
    </div>
  );
}
