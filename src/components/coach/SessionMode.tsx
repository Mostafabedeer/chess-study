"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PieceSymbol, Square } from "chess.js";
import ChessBoard from "@/src/components/board/ChessBoard";
import EnginePanel from "@/src/components/board/EnginePanel";

import BoardStage from "@/src/components/board/BoardStage";
import MoveList from "@/src/components/board/MoveList";
import { getPgnNodeShapes } from "@/src/components/board/annotation-shapes";

import { saveChapterEditorAction } from "@/src/lib/data/study-actions";
import { saveSessionNoteAction } from "@/src/lib/data/session-actions";
import {
  getNextPath,
  getNodeForPath,
  getPreviousPath,
  parsePgn,
  treeToPgn,
  type PgnPath,
  type PgnTree,
} from "@/src/lib/chess/pgn";
import { getLegalDestinations, playEditorMove } from "@/src/lib/chess/editor";
import { getMoveQualitySymbol } from "@/src/lib/chess/annotations";
import type { EngineLine } from "@/src/lib/chess/engine";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import ChapterList from "@/src/components/ui/ChapterList";
import type { Tables } from "@/src/types/database.types";
import "./session-mode.css";

type Chapter = Pick<
  Tables<"chapters">,
  "id" | "title" | "position" | "pgn" | "orientation" | "updated_at"
>;

export default function SessionMode({
  studyId,
  studyTitle,
  studentId,
  studentName,
  chapters,
  activeChapterId,
  initialNotes,
}: {
  studyId: string;
  studyTitle: string;
  studentId: string | null;
  studentName: string | null;
  chapters: Chapter[];
  activeChapterId: string | null;
  initialNotes: string;
}) {
  const router = useRouter();
  const activeIndex = chapters.findIndex(
    (chapter) => chapter.id === activeChapterId,
  );
  const activeChapter = chapters[activeIndex] ?? null;
  const editorHref = activeChapter
    ? `/studies/${studyId}/edit?chapter=${activeChapter.id}`
    : `/studies/${studyId}/edit`;

  function chapterHref(chapter: Chapter) {
    const params = new URLSearchParams({ chapter: chapter.id });
    if (studentId) params.set("student", studentId);
    return `/session/${studyId}?${params.toString()}`;
  }

  return (
    <main className='session-page'>
      <header className='session-header'>
        <div className='session-header-content'>
          <Breadcrumbs
            className='session-breadcrumbs'
            items={[
              { label: "Studies", href: "/studies" },
              { label: studyTitle, href: `/studies/${studyId}` },
              { label: "Session" },
            ]}
          />
          <div className='session-header-title'>
            <h1 className='truncate text-2xl font-medium'>
              {studentId ? `Session with ${studentName || "Student"}` : "Session"}
            </h1>
            <p className='truncate text-sm text-text-muted'>{studyTitle}</p>
          </div>
        </div>
        <Link
          href={editorHref}
          className='inline-flex min-h-11 shrink-0 items-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent'
        >
          Exit session
        </Link>
      </header>

      {activeChapter ? (
        <div className='session-main'>
          <div className='session-workspace'>
            <aside className='session-context'>
              <section className='session-chapter-card ui-card'>
                <div className='session-chapter-heading'>
                  <h2 className='break-words text-xl font-medium'>{studyTitle}</h2>
                  <p className='mt-1 text-sm text-text-muted'>
                    {chapters.length} {chapters.length === 1 ? "chapter" : "chapters"}
                  </p>
                </div>
                <label className='session-chapter-select mt-4 flex flex-col gap-2 text-sm text-text-muted'>
                  <span className='sr-only'>Select chapter</span>
                  <select
                    aria-label='Select chapter'
                    value={activeChapter.id}
                    onChange={(event) => {
                      const chapter = chapters.find(
                        (candidate) => candidate.id === event.currentTarget.value,
                      );
                      if (chapter) router.push(chapterHref(chapter));
                    }}
                    className='min-h-11 rounded-lg border border-border bg-panel-2 px-3 text-text outline-none focus-visible:ring-2 focus-visible:ring-accent'
                  >
                    {chapters.map((chapter, index) => (
                      <option key={chapter.id} value={chapter.id}>
                        {index + 1}. {chapter.title}
                      </option>
                    ))}
                  </select>
                </label>
                <nav aria-label='Study chapters' className='session-chapter-list-wrap'>
                  <ChapterList
                    variant='sidebar'
                    className='session-chapter-list'
                    items={chapters.map((chapter, index) => {
                      const parsedChapter = parsePgn(chapter.pgn);
                      const moveCount = parsedChapter.ok
                        ? Math.ceil(parsedChapter.tree.moves.length / 2)
                        : null;

                      return {
                        number: index + 1,
                        title: chapter.title,
                        meta:
                          moveCount === null
                            ? "Move count unavailable"
                            : `${moveCount} ${moveCount === 1 ? "move" : "moves"}`,
                        href: chapterHref(chapter),
                        active: chapter.id === activeChapter.id,
                      };
                    })}
                  />
                </nav>
                <nav
                  aria-label='Chapter navigation'
                  className='session-chapter-switcher'
                >
                  <button
                    type='button'
                    disabled={activeIndex <= 0}
                    onClick={() => {
                      const previousChapter = chapters[activeIndex - 1];
                      if (previousChapter) {
                        router.push(chapterHref(previousChapter));
                      }
                    }}
                    className={chapterButton}
                  >
                    Previous chapter
                  </button>
                  <button
                    type='button'
                    disabled={
                      activeIndex < 0 || activeIndex >= chapters.length - 1
                    }
                    onClick={() => {
                      const nextChapter = chapters[activeIndex + 1];
                      if (nextChapter) router.push(chapterHref(nextChapter));
                    }}
                    className={chapterButton}
                  >
                    Next chapter
                  </button>
                </nav>
              </section>
            </aside>
            <SessionBoard
              key={activeChapter.id}
              studyId={studyId}
              studentId={studentId}
              initialNotes={initialNotes}
              chapter={activeChapter}
            />
          </div>
        </div>
      ) : (
        <div className='mx-auto mt-12 max-w-xl rounded-xl border border-border bg-panel p-6 text-center'>
          <h2 className='text-xl font-semibold'>No chapters in this study</h2>
          <p className='mt-2 text-sm text-text-muted'>
            Add a chapter in the study editor before starting a session.
          </p>
          <Link
            href={editorHref}
            className='mt-5 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent'
          >
            Open study editor
          </Link>
          <PrivateSessionNotes
            key={`${studyId}:${studentId ?? "none"}`}
            studyId={studyId}
            studentId={studentId}
            initialNotes={initialNotes}
          />
        </div>
      )}
    </main>
  );
}

function SessionBoard({
  studyId,
  studentId,
  initialNotes,
  chapter,
}: {
  studyId: string;
  studentId: string | null;
  initialNotes: string;
  chapter: Chapter;
}) {
  const parsed = useMemo(() => parsePgn(chapter.pgn), [chapter.pgn]);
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
    <SessionBoardContent
      studyId={studyId}
      studentId={studentId}
      initialNotes={initialNotes}
      chapter={chapter}
      initialTree={parsed.tree}
    />
  );
}

function SessionBoardContent({
  studyId,
  studentId,
  initialNotes,
  chapter,
  initialTree,
}: {
  studyId: string;
  studentId: string | null;
  initialNotes: string;
  chapter: Chapter;
  initialTree: PgnTree;
}) {
  const [savedTree, setSavedTree] = useState(initialTree);
  const [analysisTree, setAnalysisTree] = useState<PgnTree | null>(null);
  const [currentPath, setCurrentPath] = useState<PgnPath | null>(
    initialTree.moves.length > 0 ? [0] : null,
  );
  const [orientation, setOrientation] = useState<"white" | "black">(
    chapter.orientation === "black" ? "black" : "white",
  );
  const [engineEnabled, setEngineEnabled] = useState(false);
  const [evaluation, setEvaluation] = useState<EngineLine | null>(null);
  const [promotion, setPromotion] = useState<{
    from: Square;
    to: Square;
    choices: PieceSymbol[];
  } | null>(null);
  const [savingLine, setSavingLine] = useState(false);
  const [saveError, setSaveError] = useState("");
  const tree = analysisTree ?? savedTree;
  const currentNode =
    currentPath === null ? null : getNodeForPath(tree, currentPath);
  const firstPath = useMemo<PgnPath | null>(
    () => (tree.moves.length > 0 ? [0] : null),
    [tree.moves.length],
  );
  const lastPath = useMemo<PgnPath | null>(
    () => (tree.moves.length > 0 ? [tree.moves.length - 1] : null),
    [tree.moves.length],
  );
  const nextPath =
    currentPath === null ? firstPath : getNextPath(tree, currentPath);
  const legalDests = useMemo(
    () => getLegalDestinations(tree, currentPath),
    [currentPath, tree],
  );
  const updatedAtRef = useRef(chapter.updated_at);
  const analysisOriginRef = useRef<PgnPath | null>(null);
  const isTemporary = analysisTree !== null;

  const movePrevious = useCallback(() => {
    if (currentPath) {
      setCurrentPath(getPreviousPath(tree, currentPath));
    }
  }, [currentPath, tree]);

  const moveNext = useCallback(() => {
    if (currentPath === null) {
      setCurrentPath(firstPath);
      return;
    }
    const next = getNextPath(tree, currentPath);
    if (next) setCurrentPath(next);
  }, [currentPath, firstPath, tree]);

  const moveVariation = useCallback(
    (direction: "up" | "down") => {
      if (!currentPath || !currentNode) return;
      if (currentPath.length >= 3) {
        const linePath = currentPath.slice(0, -1);
        const parentLinePath = linePath.slice(0, -2);
        const anchorIndex = linePath[linePath.length - 2];
        const variationIndex = linePath[linePath.length - 1];
        const anchor = getNodeForPath(tree, [...parentLinePath, anchorIndex]);
        const siblingIndex = variationIndex + (direction === "up" ? -1 : 1);
        const sibling = anchor?.variations[siblingIndex];
        if (sibling) {
          setCurrentPath([
            ...parentLinePath,
            anchorIndex,
            siblingIndex,
            Math.min(currentPath[currentPath.length - 1], sibling.length - 1),
          ]);
          return;
        }
        if (direction === "up") {
          setCurrentPath([...parentLinePath, anchorIndex]);
          return;
        }
      }
      if (direction === "down" && currentNode.variations.length > 0) {
        setCurrentPath([...currentPath, 0, 0]);
      }
    },
    [currentNode, currentPath, tree],
  );

  const applyMove = useCallback(
    (from: Square, to: Square, promotionPiece?: PieceSymbol) => {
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
        if (!analysisTree) analysisOriginRef.current = currentPath;
        setAnalysisTree(result.tree);
      }
      setCurrentPath(result.path);
      setPromotion(null);
      setSaveError("");
      return true;
    },
    [analysisTree, currentPath, tree],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("input, textarea, select, [contenteditable=true]")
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
          moveVariation("up");
          break;
        case "ArrowDown":
          event.preventDefault();
          moveVariation("down");
          break;
        case "Home":
          event.preventDefault();
          setCurrentPath(null);
          break;
        case "End":
          event.preventDefault();
          if (lastPath) setCurrentPath(lastPath);
          break;
        case "e":
        case "E":
          event.preventDefault();
          setEngineEnabled((enabled) => !enabled);
          break;
        case "f":
        case "F":
          event.preventDefault();
          setOrientation((current) =>
            current === "white" ? "black" : "white",
          );
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lastPath, moveNext, movePrevious, moveVariation]);

  async function addLineToChapter() {
    if (!analysisTree) return;
    setSavingLine(true);
    setSaveError("");
    try {
      const result = await saveChapterEditorAction(
        studyId,
        chapter.id,
        updatedAtRef.current,
        treeToPgn(analysisTree),
        chapter.orientation,
      );
      if (!result.ok) {
        setSaveError(result.error);
        return;
      }
      updatedAtRef.current = result.updatedAt;
      setSavedTree(analysisTree);
      setAnalysisTree(null);
      analysisOriginRef.current = null;
    } catch (cause) {
      setSaveError(
        cause instanceof Error ? cause.message : "Could not save this line.",
      );
    } finally {
      setSavingLine(false);
    }
  }

  function resetToChapter() {
    setAnalysisTree(null);
    setCurrentPath(analysisOriginRef.current);
    analysisOriginRef.current = null;
    setPromotion(null);
    setSaveError("");
  }

  return (
    <div className='session-board-layout'>
      <section className='session-board-main'>
        <BoardStage
          orientation={orientation}
          evaluation={engineEnabled ? evaluation?.score : null}
        >
          <ChessBoard
            fen={currentNode?.fen ?? tree.initialFen}
            orientation={orientation}
            lastMove={currentNode ? [currentNode.from, currentNode.to] : null}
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
                onClick={() => applyMove(promotion.from, promotion.to, piece)}
                className={sessionButton}
              >
                {piece.toUpperCase()}
              </button>
            ))}
          </div>
        )}
        <div className='session-board-controls'>
          <div className='flex flex-wrap justify-center gap-3'>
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
                  current === "white" ? "black" : "white",
                )
              }
              className={`${sessionButton} lg:hidden`}
            >
              Flip board
            </button>
          </div>
          {isTemporary && (
            <div className='mt-4 rounded-xl border border-accent bg-panel p-4'>
              <p role='status' className='text-sm text-text-soft'>
                Temporary analysis line — not saved to the chapter.
              </p>
              {saveError && (
                <p role='alert' className='mt-2 text-sm text-text'>
                  {saveError}
                </p>
              )}
              <div className='mt-3 flex flex-wrap gap-2'>
                <button
                  type='button'
                  disabled={savingLine}
                  onClick={resetToChapter}
                  className={sessionButton}
                >
                  Reset to chapter
                </button>
                <button
                  type='button'
                  disabled={savingLine}
                  onClick={() => void addLineToChapter()}
                  className={`${sessionButton} bg-accent font-semibold text-accent-text`}
                >
                  {savingLine ? "Saving..." : "Add this line to the chapter"}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <aside className='session-side'>
        <div id='board-symbol-tools' className='chess-board-symbol-host' />
        <button
          type='button'
          aria-label={`Flip board. Current orientation: ${orientation}`}
          onClick={() =>
            setOrientation((current) =>
              current === "white" ? "black" : "white",
            )
          }
          className={`${sessionButton} hidden self-start lg:inline-flex`}
        >
          Flip board
        </button>
        <EnginePanel
          fen={currentNode?.fen ?? tree.initialFen}
          enabled={engineEnabled}
          onEnabledChange={setEngineEnabled}
          onPrimaryLineChange={setEvaluation}
        />
        <section aria-label='Move list'>
          <MoveList
            tree={tree}
            currentPath={currentPath}
            onSelect={setCurrentPath}
          />
        </section>
        {saveError && !isTemporary && (
          <p role='alert' className='text-sm text-text'>
            {saveError}
          </p>
        )}
        <PrivateSessionNotes
          key={`${studyId}:${studentId ?? "none"}`}
          studyId={studyId}
          studentId={studentId}
          initialNotes={initialNotes}
        />
      </aside>
    </div>
  );
}

function PrivateSessionNotes({
  studyId,
  studentId,
  initialNotes,
}: {
  studyId: string;
  studentId: string | null;
  initialNotes: string;
}) {
  const [body, setBody] = useState(initialNotes);
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const [error, setError] = useState("");
  const savedBodyRef = useRef(initialNotes);
  const currentBodyRef = useRef(initialNotes);
  const savingRef = useRef(false);
  const queuedBodyRef = useRef<string | null>(null);
  const saveActionRef = useRef<(value: string) => Promise<void>>(
    async () => {},
  );
  const debounceRef = useRef<number | null>(null);

  const saveNow = useCallback(
    async (value: string) => {
      if (value === savedBodyRef.current) return;
      if (savingRef.current) {
        queuedBodyRef.current = value;
        return;
      }

      savingRef.current = true;
      setStatus("saving");
      setError("");
      try {
        const result = await saveSessionNoteAction(studyId, studentId, value);
        if (result.error) {
          setError(result.error);
          setStatus("error");
          return;
        }
        savedBodyRef.current = value;
        if (currentBodyRef.current === value) setStatus("saved");
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not save private session notes.",
        );
        setStatus("error");
      } finally {
        savingRef.current = false;
        const queuedBody = queuedBodyRef.current;
        queuedBodyRef.current = null;
        if (queuedBody !== null && queuedBody !== savedBodyRef.current) {
          void saveActionRef.current(queuedBody);
        }
      }
    },
    [studyId, studentId],
  );

  useEffect(() => {
    saveActionRef.current = saveNow;
  }, [saveNow]);

  useEffect(() => {
    if (body === savedBodyRef.current) return;
    debounceRef.current = window.setTimeout(
      () => void saveActionRef.current(body),
      900,
    );
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, [body]);

  function saveOnBlur() {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    void saveActionRef.current(currentBodyRef.current);
  }

  return (
    <section className='session-notes-panel ui-card p-4 sm:p-5'>
      <div className='mb-3 flex items-center justify-between gap-3'>
        <label
          htmlFor='private-session-notes'
          className='font-semibold text-text'
        >
          Private notes
        </label>
        <span role='status' className='text-sm text-text-muted'>
          {status === "saving"
            ? "Saving..."
            : status === "saved"
              ? "Saved"
              : ""}
        </span>
      </div>
      <textarea
        id='private-session-notes'
        value={body}
        maxLength={10000}
        onChange={(event) => {
          currentBodyRef.current = event.target.value;
          setBody(event.target.value);
          setError("");
        }}
        onBlur={saveOnBlur}
        placeholder='Private notes for this session'
        className='min-h-56 w-full resize-y rounded-lg border border-border bg-background p-3 text-[15px] leading-6 text-text-soft outline-none focus-visible:ring-2 focus-visible:ring-accent'
      />
      <p className='mt-1 text-right text-xs text-text-muted'>
        {Array.from(body).length}/10000
      </p>
      {error && (
        <p role='alert' className='mt-2 text-sm text-text'>
          {error}{" "}
          <button
            type='button'
            onClick={() => void saveActionRef.current(currentBodyRef.current)}
            className='min-h-11 underline outline-none focus-visible:ring-2 focus-visible:ring-accent'
          >
            Retry
          </button>
        </p>
      )}
    </section>
  );
}

const chapterButton =
  "inline-flex min-h-11 items-center rounded-lg bg-panel-2 px-3 text-sm text-text-soft outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50";
const sessionButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50";
