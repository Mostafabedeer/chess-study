"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PieceSymbol, Square } from "chess.js";
import type { DrawShape } from "chessground/draw";
import ChessBoard from "@/src/components/board/ChessBoard";
import EnginePanel from "@/src/components/board/EnginePanel";

import BoardStage from "@/src/components/board/BoardStage";
import MoveList from "@/src/components/board/MoveList";
import {
  getLiveSessionShapes,
  getPgnAnnotationsFromShapes,
  getPgnNodeShapes,
} from "@/src/components/board/annotation-shapes";

import { saveChapterEditorAction } from "@/src/lib/data/study-actions";
import { saveSessionNoteAction } from "@/src/lib/data/session-actions";
import { endLiveSession } from "@/src/lib/data/live-session-actions";
import {
  useCoachLiveSession,
  type LiveSessionClientInfo,
} from "@/src/components/coach/useCoachLiveSession";
import {
  getNextPath,
  getNodeForPath,
  getPreviousPath,
  parsePgn,
  treeToPgn,
  type PgnPath,
  type PgnTree,
} from "@/src/lib/chess/pgn";
import {
  createStudyEditorState,
  getLegalDestinations,
  playEditorMove,
  studyEditorReducer,
} from "@/src/lib/chess/editor";
import { getMoveQualitySymbol } from "@/src/lib/chess/annotations";
import type { EngineLine } from "@/src/lib/chess/engine";
import { getLivePath } from "@/src/lib/live/path";
import type { LiveStateInput } from "@/src/lib/live/types";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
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
  coachId,
  liveSession,
  chapters,
  activeChapterId,
  initialNotes,
}: {
  studyId: string;
  studyTitle: string;
  studentId: string | null;
  studentName: string | null;
  coachId: string;
  liveSession: LiveSessionClientInfo | null;
  chapters: Chapter[];
  activeChapterId: string | null;
  initialNotes: string;
}) {
  const router = useRouter();
  const live = useCoachLiveSession(liveSession, coachId);
  const [timerNow, setTimerNow] = useState(0);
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
    if (liveSession) params.set("live", liveSession.id);
    return `/session/${studyId}?${params.toString()}`;
  }

  useEffect(() => {
    if (!liveSession) return;
    const timer = window.setInterval(() => setTimerNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [liveSession]);

  async function finishLiveSession() {
    if (!liveSession || !window.confirm("End this live session?")) return;
    live.setError("");
    await live.broadcastEnded("coach_ended");
    const result = await endLiveSession(liveSession.id);
    if (result.error) {
      live.setError(result.error);
      return;
    }
    router.push(`/studies/${studyId}`);
  }

  const studentPresence = live.presence.find((item) => item.role === "student");
  const connectionLabel = live.status === "reconnecting"
    ? "Reconnecting…"
    : live.status === "connecting"
      ? "Connecting…"
      : studentPresence?.lookingAround
        ? `${studentName || "Student"} is looking around`
        : studentPresence
          ? `${studentName || "Student"} connected`
          : `Waiting for ${studentName || "Student"}`;
  const elapsedSeconds = liveSession
    ? Math.max(0, Math.floor((timerNow - Date.parse(liveSession.startedAt)) / 1000))
    : 0;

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
        <div className='session-header-actions'>
          {liveSession && (
            <>
              <span className="session-live-pill" aria-label="Live session">
                LIVE · {formatElapsedTime(elapsedSeconds)}
              </span>
              <span
                className={`session-live-connection${live.status === "reconnecting" ? " is-reconnecting" : ""}`}
                role="status"
              >
                {connectionLabel}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={live.sharing}
                onClick={() => void live.toggleSharing()}
                className={`session-live-sharing${live.sharing ? " is-sharing" : ""}`}
              >
                {live.sharing ? "Sharing your board" : "Sharing paused"}
              </button>
              <button
                type="button"
                onClick={() => void finishLiveSession()}
                className="session-live-end"
              >
                End session
              </button>
            </>
          )}
          {activeChapter && (
            <nav
              aria-label='Chapter navigation'
              className='session-header-chapter-nav'
            >
              <button
                type='button'
                aria-label='Previous chapter'
                disabled={activeIndex <= 0}
                onClick={() => {
                  const previousChapter = chapters[activeIndex - 1];
                  if (previousChapter) router.push(chapterHref(previousChapter));
                }}
                className='session-chapter-arrow'
              >
                ‹
              </button>
              <select
                aria-label={`Select chapter; currently ${activeIndex + 1} of ${chapters.length}`}
                value={activeChapter.id}
                onChange={(event) => {
                  const chapter = chapters.find(
                    (candidate) => candidate.id === event.currentTarget.value,
                  );
                  if (chapter) router.push(chapterHref(chapter));
                }}
                className='session-chapter-select-header'
              >
                {chapters.map((chapter, index) => (
                  <option key={chapter.id} value={chapter.id}>
                    Chapter {index + 1} of {chapters.length}
                  </option>
                ))}
              </select>
              <button
                type='button'
                aria-label='Next chapter'
                disabled={
                  activeIndex < 0 || activeIndex >= chapters.length - 1
                }
                onClick={() => {
                  const nextChapter = chapters[activeIndex + 1];
                  if (nextChapter) router.push(chapterHref(nextChapter));
                }}
                className='session-chapter-arrow'
              >
                ›
              </button>
            </nav>
          )}
          <Link
            href={editorHref}
            className='inline-flex min-h-11 shrink-0 items-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent'
          >
            Exit session
          </Link>
        </div>
      </header>

      {live.error && (
        <p role="alert" className="session-live-error">
          {live.error}
        </p>
      )}

      {activeChapter ? (
        <div className='session-main'>
          <div className='session-workspace'>
            <SessionBoard
              key={activeChapter.id}
              studyId={studyId}
              studentId={studentId}
              initialNotes={initialNotes}
              chapter={activeChapter}
              onLiveState={liveSession ? live.publishState : undefined}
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
  onLiveState,
}: {
  studyId: string;
  studentId: string | null;
  initialNotes: string;
  chapter: Chapter;
  onLiveState?: (state: LiveStateInput) => void;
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
      onLiveState={onLiveState}
    />
  );
}

function SessionBoardContent({
  studyId,
  studentId,
  initialNotes,
  chapter,
  initialTree,
  onLiveState,
}: {
  studyId: string;
  studentId: string | null;
  initialNotes: string;
  chapter: Chapter;
  initialTree: PgnTree;
  onLiveState?: (state: LiveStateInput) => void;
}) {
  const [state, dispatch] = useReducer(
    studyEditorReducer,
    initialTree,
    (tree) => ({
      ...createStudyEditorState(
        tree,
        chapter.orientation === "black" ? "black" : "white",
      ),
      currentPath: tree.moves.length > 0 ? [0] : null,
    }),
  );
  const [rootShapes, setRootShapes] = useState<DrawShape[]>([]);
  const tree = state.tree;
  const currentPath = state.currentPath;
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
  const [savedRevision, setSavedRevision] = useState(0);
  const [saveState, setSaveState] = useState<
    "saved" | "saving" | "error" | "conflict"
  >("saved");
  const [saveError, setSaveError] = useState("");
  const currentNode =
    currentPath === null ? null : getNodeForPath(tree, currentPath);
  const liveState = useMemo<LiveStateInput>(() => {
    const quality = getMoveQualitySymbol(currentNode?.nags);
    const livePath = getLivePath(initialTree, tree, currentPath);
    return {
      chapterId: chapter.id,
      path: livePath.path,
      fen: currentNode?.fen ?? tree.initialFen,
      lastMove: currentNode ? [currentNode.from, currentNode.to] : null,
      orientation,
      shapes: getLiveSessionShapes(currentNode, rootShapes),
      badge:
        currentNode?.to && quality
          ? { square: currentNode.to, symbol: quality }
          : null,
      tempLine: livePath.tempLine,
    };
  }, [chapter.id, currentNode, currentPath, initialTree, orientation, rootShapes, tree]);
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
  const isDirty = state.revision !== savedRevision;
  const stateRef = useRef(state);
  const savedRevisionRef = useRef(0);
  const updatedAtRef = useRef(chapter.updated_at);
  const savingRef = useRef(false);
  const queuedSaveRef = useRef(false);
  const saveActionRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    onLiveState?.(liveState);
  }, [liveState, onLiveState]);

  const saveNow = useCallback(async () => {
    if (savingRef.current) {
      queuedSaveRef.current = true;
      return;
    }
    const snapshot = stateRef.current;
    if (snapshot.revision === savedRevisionRef.current) return;

    savingRef.current = true;
    setSaveState("saving");
    setSaveError("");
    let succeeded = false;
    try {
      const result = await saveChapterEditorAction(
        studyId,
        chapter.id,
        updatedAtRef.current,
        treeToPgn(snapshot.tree),
        chapter.orientation,
      );
      if (!result.ok) {
        setSaveError(result.error);
        setSaveState(result.conflict ? "conflict" : "error");
        queuedSaveRef.current = false;
        return;
      }

      updatedAtRef.current = result.updatedAt;
      savedRevisionRef.current = snapshot.revision;
      setSavedRevision(snapshot.revision);
      succeeded = true;
      if (stateRef.current.revision === snapshot.revision) {
        setSaveState("saved");
      }
    } catch (cause) {
      setSaveError(
        cause instanceof Error ? cause.message : "Could not save this chapter.",
      );
      setSaveState("error");
      queuedSaveRef.current = false;
    } finally {
      savingRef.current = false;
      if (
        succeeded &&
        (queuedSaveRef.current ||
          stateRef.current.revision !== savedRevisionRef.current)
      ) {
        queuedSaveRef.current = false;
        void saveActionRef.current();
      }
    }
  }, [chapter.id, chapter.orientation, studyId]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    saveActionRef.current = saveNow;
  }, [saveNow]);

  useEffect(() => {
    if (!isDirty || saveState === "conflict" || saveState === "error") return;
    const timeout = window.setTimeout(() => {
      void saveActionRef.current();
    }, 900);
    return () => window.clearTimeout(timeout);
  }, [isDirty, saveState, state.revision]);

  useEffect(() => {
    if (!isDirty) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [isDirty]);

  const movePrevious = useCallback(() => {
    if (currentPath) {
      dispatch({ type: "select", path: getPreviousPath(tree, currentPath) });
    }
  }, [currentPath, tree]);

  const moveNext = useCallback(() => {
    if (currentPath === null) {
      dispatch({ type: "select", path: firstPath });
      return;
    }
    const next = getNextPath(tree, currentPath);
    if (next) dispatch({ type: "select", path: next });
  }, [currentPath, dispatch, firstPath, tree]);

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
          dispatch({
            type: "select",
            path: [
              ...parentLinePath,
              anchorIndex,
              siblingIndex,
              Math.min(currentPath[currentPath.length - 1], sibling.length - 1),
            ],
          });
          return;
        }
        if (direction === "up") {
          dispatch({
            type: "select",
            path: [...parentLinePath, anchorIndex],
          });
          return;
        }
      }
      if (direction === "down" && currentNode.variations.length > 0) {
        dispatch({ type: "select", path: [...currentPath, 0, 0] });
      }
    },
    [currentNode, currentPath, dispatch, tree],
  );

  const applyMove = useCallback(
    (from: Square, to: Square, promotionPiece?: PieceSymbol) => {
      if (saveState === "conflict") return false;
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
      dispatch({
        type: "play",
        from,
        to,
        ...(promotionPiece ? { promotion: promotionPiece } : {}),
      });
      setPromotion(null);
      setSaveError("");
      return true;
    },
    [currentPath, dispatch, saveState, tree],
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
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (saveState !== "conflict") {
          dispatch({ type: event.shiftKey ? "redo" : "undo" });
        }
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
          dispatch({ type: "select", path: null });
          break;
        case "End":
          event.preventDefault();
          if (lastPath) dispatch({ type: "select", path: lastPath });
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
  }, [dispatch, lastPath, moveNext, movePrevious, moveVariation, saveState]);

  return (
    <div className='session-board-layout'>
      <section className='session-board-main'>
        <BoardStage
          evaluation={evaluation?.score}
          showEvaluationBar={engineEnabled}
          reserveEvaluationSpace
        >
          <ChessBoard
            fen={currentNode?.fen ?? tree.initialFen}
            orientation={orientation}
            lastMove={currentNode ? [currentNode.from, currentNode.to] : null}
            annotationSquare={currentNode?.to}
            moveAnnotation={getMoveQualitySymbol(currentNode?.nags)}
            shapes={currentNode ? getPgnNodeShapes(currentNode) : rootShapes}
            drawing={
              saveState !== 'conflict' && (currentNode || onLiveState)
                ? 'save'
                : 'off'
            }
            positionKey={currentPath?.join('.') ?? 'start'}
            symbolsHostId='board-symbol-tools'
            showSymbols={saveState !== 'conflict'}
            moveNags={currentNode?.nags ?? []}
            legalDests={legalDests}
            onMove={applyMove}
            onShapesChange={(shapes) => {
              if (currentNode) {
                dispatch({
                  type: 'annotations',
                  ...getPgnAnnotationsFromShapes(shapes),
                });
              } else if (onLiveState) {
                setRootShapes(shapes);
              }
            }}
            onToggleSymbol={(nag) => dispatch({ type: 'toggle-nag', nag })}
            viewOnly={saveState === 'conflict'}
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
                onClick={() => dispatch({ type: 'select', path: null })}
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
                onClick={() =>
                  lastPath && dispatch({ type: 'select', path: lastPath })
                }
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
              className={`${sessionButton} session-mobile-flip`}
            >
              Flip board
            </button>
          </div>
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
          className={`${sessionButton} session-desktop-flip self-start`}
        >
          Flip board
        </button>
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
            onSelect={(path) => dispatch({ type: 'select', path })}
          />
          <div className='mt-2 flex flex-wrap gap-2'>
            <button
              type='button'
              aria-label='Delete from here'
              title='Delete this move and the rest of the line'
              disabled={!currentPath || saveState === 'conflict'}
              onClick={() => dispatch({ type: 'delete-from-here' })}
              className={sessionButton}
            >
              Delete
            </button>
            <button
              type='button'
              disabled={!state.undoStack.length || saveState === 'conflict'}
              onClick={() => dispatch({ type: 'undo' })}
              className={sessionButton}
            >
              Undo
            </button>
            <button
              type='button'
              disabled={!state.redoStack.length || saveState === 'conflict'}
              onClick={() => dispatch({ type: 'redo' })}
              className={sessionButton}
            >
              Redo
            </button>
          </div>
          <p role='status' aria-live='polite' className='mt-2 text-xs text-text-muted'>
            {saveState === 'conflict'
              ? 'Saving stopped because the chapter changed elsewhere.'
              : saveState === 'saving'
              ? 'Saving changes...'
              : isDirty
                ? 'Changes will save automatically.'
                : 'All changes saved.'}
          </p>
          {saveError && (
            <p role='alert' className='mt-2 text-sm text-text'>
              {saveError}{' '}
              {saveState === 'error' && (
                <button
                  type='button'
                  onClick={() => void saveActionRef.current()}
                  className='min-h-11 underline outline-none focus-visible:ring-2 focus-visible:ring-accent'
                >
                  Retry
                </button>
              )}
            </p>
          )}
        </section>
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

function formatElapsedTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

const sessionButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50";
