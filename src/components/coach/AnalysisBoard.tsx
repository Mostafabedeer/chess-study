"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import type { PieceSymbol, Square } from "chess.js";
import ChessBoard from "@/src/components/board/ChessBoard";
import BoardStage from "@/src/components/board/BoardStage";
import EnginePanel from "@/src/components/board/EnginePanel";
import MoveList from "@/src/components/board/MoveList";
import Button from "@/src/components/ui/Button";
import Dialog from "@/src/components/ui/Dialog";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { InlineError } from "@/src/components/coach/studies/StudiesDialogs";
import {
  getNextPath,
  getNodeForPath,
  getPreviousPath,
  parsePgn,
  treeToPgn,
  type PgnPath,
} from "@/src/lib/chess/pgn";
import { getMoveNavigationBoundary } from "@/src/lib/chess/keyboard-navigation";
import { getLegalDestinations, playEditorMove } from "@/src/lib/chess/editor";
import { createPositionPgn, type BoardOrientation } from "@/src/lib/chess/position";
import type { EngineLine } from "@/src/lib/chess/engine";
import { createPositionChapterAction } from "@/src/lib/data/position-actions";

interface AnalysisBoardProps {
  initialFen: string;
  initialError: string;
  studies: { id: string; title: string }[];
  categories: { id: string; name: string }[];
}

export default function AnalysisBoard({
  initialFen,
  initialError,
  studies,
  categories,
}: AnalysisBoardProps) {
  const parsed = useMemo(() => parsePgn(createPositionPgn(initialFen)), [initialFen]);
  const [tree, setTree] = useState(parsed.ok ? parsed.tree : null);
  const [currentPath, setCurrentPath] = useState<PgnPath | null>(null);
  const [orientation, setOrientation] = useState<BoardOrientation>("white");
  const [engineEnabled, setEngineEnabled] = useState(false);
  const [evaluation, setEvaluation] = useState<EngineLine | null>(null);
  const [showChapterDialog, setShowChapterDialog] = useState(false);
  const [selectedStudyId, setSelectedStudyId] = useState(studies[0]?.id ?? "new");
  const [selectedCategoryId, setSelectedCategoryId] = useState(categories[0]?.id ?? "");
  const [newStudyTitle, setNewStudyTitle] = useState("");
  const [chapterTitle, setChapterTitle] = useState("Analysis line");
  const [chapterError, setChapterError] = useState("");
  const [pending, startTransition] = useTransition();
  const currentNode = currentPath && tree ? getNodeForPath(tree, currentPath) : null;
  const currentFen = currentNode?.fen ?? tree?.initialFen ?? initialFen;
  const nextPath = useMemo(
    () => currentPath === null || !tree
      ? tree?.moves.length ? [0] : null
      : getNextPath(tree, currentPath),
    [currentPath, tree],
  );
  const lastPath = useMemo(
    () => tree && tree.moves.length ? [tree.moves.length - 1] : null,
    [tree],
  );
  const legalDests = useMemo(
    () => tree ? getLegalDestinations(tree, currentPath) : new Map(),
    [currentPath, tree],
  );
  const movePrevious = useCallback(() => {
    if (tree && currentPath) setCurrentPath(getPreviousPath(tree, currentPath));
  }, [currentPath, tree]);
  const moveNext = useCallback(() => {
    if (currentPath === null) setCurrentPath(nextPath);
    else if (tree) setCurrentPath(getNextPath(tree, currentPath));
  }, [currentPath, nextPath, tree]);
  const applyMove = useCallback((from: Square, to: Square, promotion?: PieceSymbol) => {
    if (!tree) return false;
    const result = playEditorMove(tree, currentPath, from, to, promotion);
    if (result.kind === "promotion" || result.kind === "unchanged") return false;
    if (result.tree !== tree) setTree(result.tree);
    setCurrentPath(result.path);
    return true;
  }, [currentPath, tree]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const boundary = getMoveNavigationBoundary(event.key);
      if (target instanceof HTMLElement) {
        if (target.closest("input, textarea, select, [contenteditable=true]")) return;
        if (target.closest("button") && !boundary) return;
      }
      if (boundary) {
        event.preventDefault();
        setCurrentPath(boundary === "start" ? null : lastPath);
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        movePrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        moveNext();
      } else if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        setOrientation((current) => current === "white" ? "black" : "white");
      } else if (event.key.toLowerCase() === "e") {
        event.preventDefault();
        setEngineEnabled((enabled) => !enabled);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lastPath, moveNext, movePrevious]);

  function reset() {
    const fresh = parsePgn(createPositionPgn(initialFen));
    if (!fresh.ok) return;
    setTree(fresh.tree);
    setCurrentPath(null);
    setEvaluation(null);
  }

  function addLineAsChapter() {
    if (!tree) return;
    setChapterError("");
    const pgn = treeToPgn(tree);
    startTransition(async () => {
      try {
        const result = await createPositionChapterAction({
          title: chapterTitle,
          fen: tree.initialFen,
          orientation,
          pgn,
          ...(selectedStudyId === "new"
            ? { studyTitle: newStudyTitle, categoryId: selectedCategoryId }
            : { studyId: selectedStudyId }),
        });
        if (result.error || !result.studyId || !result.chapterId) {
          setChapterError(result.error ?? "Could not add this line as a chapter.");
          return;
        }
        setShowChapterDialog(false);
      } catch (error) {
        setChapterError(error instanceof Error ? error.message : "Could not add this line as a chapter.");
      }
    });
  }

  if (initialError || !parsed.ok || !tree) {
    return (
      <main className="analysis-page session-page">
        <div role="alert" className="analysis-error">
          <h1>Analysis unavailable</h1>
          <p>{initialError || (parsed.ok ? "Could not load this position." : parsed.error)}</p>
          <Link href="/board-editor">Open the board editor</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="analysis-page session-page">
      <header className="session-header">
        <div className="session-header-content">
          <Breadcrumbs className="session-breadcrumbs" items={[{ label: "Analysis board (private)" }]} />
        </div>
        <div className="analysis-header-actions">
          <button type="button" className="analysis-header-button" onClick={reset}>Reset</button>
          <button
            type="button"
            className="analysis-header-button hidden lg:inline-flex"
            onClick={() => setOrientation((current) => current === "white" ? "black" : "white")}
          >
            Flip board
          </button>
          <Link href={`/board-editor?fen=${encodeURIComponent(currentFen)}`} className="analysis-header-button">
            Exit analysis
          </Link>
        </div>
      </header>

      <div className="session-main">
        <div className="session-workspace analysis-workspace">
          <section className="session-board-main analysis-board-main">
            <BoardStage
              evaluation={evaluation?.score}
              showEvaluationBar={engineEnabled}
              reserveEvaluationSpace={engineEnabled}
            >
              <ChessBoard
                fen={currentFen}
                orientation={orientation}
                bestMove={engineEnabled ? evaluation?.bestMove : null}
                lastMove={currentNode ? [currentNode.from, currentNode.to] : null}
                positionKey={currentPath?.join(".") ?? "start"}
                symbolsHostId="analysis-symbols"
                legalDests={legalDests}
                onMove={applyMove}
                viewOnly={false}
              />
            </BoardStage>
            <nav className="analysis-move-navigation" aria-label="Move navigation">
              <button type="button" aria-label="First move" disabled={!currentPath} onClick={() => setCurrentPath(null)}>|&lt;</button>
              <button type="button" aria-label="Previous move" disabled={!currentPath} onClick={movePrevious}>&lt;</button>
              <button type="button" aria-label="Next move" disabled={!nextPath} onClick={moveNext}>&gt;</button>
              <button type="button" aria-label="Last move" disabled={!lastPath} onClick={() => lastPath && setCurrentPath(lastPath)}>&gt;|</button>
              <button type="button" aria-label={`Flip board. Current orientation: ${orientation}`} onClick={() => setOrientation((current) => current === "white" ? "black" : "white")}>Flip board</button>
            </nav>
          </section>

          <aside className="session-side analysis-side">
            <section className="ui-card analysis-actions-card">
              <div id="analysis-symbols" className="chess-board-symbol-host" />
              <div>
                <h1>Analysis board</h1>
                <p>Private coach analysis. Engine output is never shown to students.</p>
              </div>
              <Button
                variant="secondary"
                size="44"
                disabled={!tree.moves.length}
                onClick={() => {
                  setChapterError("");
                  setShowChapterDialog(true);
                }}
              >
                Add this line to a study as a chapter
              </Button>
            </section>
            <EnginePanel
              fen={currentFen}
              enabled={engineEnabled}
              onEnabledChange={setEngineEnabled}
              onPrimaryLineChange={setEvaluation}
              primaryLine={evaluation}
            />
            <section aria-label="Move list">
              <MoveList tree={tree} currentPath={currentPath} onSelect={setCurrentPath} />
            </section>
          </aside>
        </div>
      </div>

      <Dialog
        open={showChapterDialog}
        onOpenChange={setShowChapterDialog}
        title="Add this line as a chapter"
        className="analysis-chapter-dialog"
      >
        <div className="analysis-dialog-body">
          <p>The analyzed line will be saved as a chapter in the selected study.</p>
          {chapterError && <InlineError>{chapterError}</InlineError>}
          <label className="analysis-field">
            <span>Study</span>
            <select value={selectedStudyId} onChange={(event) => setSelectedStudyId(event.target.value)}>
              {studies.map((study) => <option key={study.id} value={study.id}>{study.title}</option>)}
              <option value="new">Create a new study</option>
            </select>
          </label>
          {selectedStudyId === "new" && (
            <>
              <label className="analysis-field">
                <span>Study title</span>
                <input value={newStudyTitle} onChange={(event) => setNewStudyTitle(event.target.value)} maxLength={120} />
              </label>
              <label className="analysis-field">
                <span>Category</span>
                <select value={selectedCategoryId} onChange={(event) => setSelectedCategoryId(event.target.value)}>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
            </>
          )}
          <label className="analysis-field">
            <span>Chapter title</span>
            <input value={chapterTitle} onChange={(event) => setChapterTitle(event.target.value)} maxLength={120} />
          </label>
          <label className="analysis-field">
            <span>Board orientation</span>
            <select value={orientation} onChange={(event) => setOrientation(event.target.value as BoardOrientation)}>
              <option value="white">White at the bottom</option>
              <option value="black">Black at the bottom</option>
            </select>
          </label>
          <div className="analysis-dialog-actions">
            <Button variant="secondary" size="44" onClick={() => setShowChapterDialog(false)}>Cancel</Button>
            <Button
              size="44"
              disabled={pending || !chapterTitle.trim() || (selectedStudyId === "new" && (!newStudyTitle.trim() || !selectedCategoryId))}
              onClick={addLineAsChapter}
            >
              {pending ? "Adding…" : "Add chapter"}
            </Button>
          </div>
        </div>
      </Dialog>
    </main>
  );
}