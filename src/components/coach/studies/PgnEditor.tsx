"use client";

import type { PieceSymbol, Square } from "chess.js";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import ChessBoard from "@/src/components/board/ChessBoard";
import EnginePanel from "@/src/components/board/EnginePanel";
import BoardDisplayOptions from "@/src/components/board/BoardDisplayOptions";
import BoardStage from "@/src/components/board/BoardStage";
import { useBoardDisplayOptions } from "@/src/components/board/useBoardDisplayOptions";
import { getPgnNodeShapes } from "@/src/components/board/annotation-shapes";
import MoveList from "@/src/components/board/MoveList";
import "../../board/pgn-viewer.css";
import SessionStartDialog, {
  type SessionStudentOption,
} from "@/src/components/coach/SessionStartDialog";
import {
  getNextPath,
  getNodeForPath,
  getPathForPosition,
  getPreviousPath,
  parsePgn,
  treeToPgn,
  type PgnAnnotationColor,
  type PgnPath,
  type PgnPositionReference,
  type PgnTree,
} from "@/src/lib/chess/pgn";
import {
  createStudyEditorState,
  getLegalDestinations,
  playEditorMove,
  studyEditorReducer,
} from "@/src/lib/chess/editor";
import { saveChapterEditorAction } from "@/src/lib/data/study-actions";
import type { ChapterRow } from "@/src/lib/data/studies";
import {
  MOVE_QUALITY_ANNOTATIONS,
  getMoveQualitySymbol,
  POSITION_ANNOTATIONS,
} from "@/src/lib/chess/annotations";
import type { EngineLine } from "@/src/lib/chess/engine";

const COLORS: Array<{ value: PgnAnnotationColor; label: string }> = [
  { value: "green", label: "Green" },
  { value: "red", label: "Red" },
  { value: "yellow", label: "Yellow" },
  { value: "blue", label: "Blue" },
];

const PROMOTION_LABELS: Record<PieceSymbol, string> = {
  q: "Queen",
  r: "Rook",
  b: "Bishop",
  n: "Knight",
  p: "Pawn",
  k: "King",
};

interface PgnEditorProps {
  studyId: string;
  studyTitle: string;
  chapter: ChapterRow;
  chapters: ChapterRow[];
  sessionStudents: SessionStudentOption[];
  initialPosition?: PgnPositionReference | null;
}

export default function PgnEditor(props: PgnEditorProps) {
  const parsed = useMemo(() => parsePgn(props.chapter.pgn), [props.chapter.pgn]);
  if (!parsed.ok) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-error-border bg-error-bg p-5 text-text"
      >
        {parsed.error}
      </div>
    );
  }

  return (
    <EditorContent
      key={props.chapter.id}
      {...props}
      initialTree={parsed.tree}
    />
  );
}

function EditorContent({
  studyId,
  studyTitle,
  chapter,
  chapters,
  sessionStudents,
  initialPosition,
  initialTree,
}: PgnEditorProps & { initialTree: PgnTree }) {
  const { options: boardOptions, setOptions: setBoardOptions } =
    useBoardDisplayOptions();
  const initialOrientation: "white" | "black" =
    chapter.orientation === "black" ? "black" : "white";
  const [state, dispatch] = useReducer(
    studyEditorReducer,
    {
      tree: initialTree,
      orientation: initialOrientation,
      currentPath: initialPosition
        ? getPathForPosition(initialTree, initialPosition)
        : null,
    },
    ({ tree, orientation, currentPath }) => ({
      ...createStudyEditorState(tree, orientation),
      currentPath,
    }),
  );
  const [savedRevision, setSavedRevision] = useState(0);
  const [saveState, setSaveState] = useState<
    "saved" | "saving" | "error" | "conflict"
  >("saved");
  const [saveError, setSaveError] = useState("");
  const [activeTool, setActiveTool] = useState<
    "arrow" | "highlight" | "symbol" | null
  >(null);
  const [drawingColor, setDrawingColor] =
    useState<PgnAnnotationColor>("yellow");
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [engineEnabled, setEngineEnabled] = useState(false);
  const [evaluation, setEvaluation] = useState<EngineLine | null>(null);
  const [promotion, setPromotion] = useState<{
    from: Square;
    to: Square;
    choices: PieceSymbol[];
  } | null>(null);
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const stateRef = useRef(state);
  const updatedAtRef = useRef(chapter.updated_at);
  const savedRevisionRef = useRef(savedRevision);
  const savingRef = useRef(false);
  const queuedSaveRef = useRef(false);
  const saveActionRef = useRef<() => Promise<void>>(async () => {});
  const skipUnloadWarningRef = useRef(false);
  const currentNode =
    state.currentPath === null
      ? null
      : getNodeForPath(state.tree, state.currentPath);
  const dirty = state.revision !== savedRevision;
  const legalDests = useMemo(
    () => getLegalDestinations(state.tree, state.currentPath),
    [state.tree, state.currentPath],
  );
  const firstPath = useMemo<PgnPath | null>(
    () => (state.tree.moves.length > 0 ? [0] : null),
    [state.tree.moves.length],
  );
  const lastPath = useMemo<PgnPath | null>(
    () =>
      state.tree.moves.length > 0 ? [state.tree.moves.length - 1] : null,
    [state.tree.moves.length],
  );
  const nextPath =
    state.currentPath === null
      ? firstPath
      : getNextPath(state.tree, state.currentPath);
  const nextNode =
    state.currentPath === null
      ? null
      : getNodeForPath(state.tree, state.currentPath);
  const isLastMainMove =
    state.currentPath?.length === 1 &&
    lastPath !== null &&
    state.currentPath[0] === lastPath[0];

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
        snapshot.orientation,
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
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Could not save chapter.",
      );
      setSaveState("error");
      queuedSaveRef.current = false;
    } finally {
      savingRef.current = false;
      if (succeeded && queuedSaveRef.current) {
        queuedSaveRef.current = false;
        void saveActionRef.current();
      }
    }
  }, [chapter.id, studyId]);
  const hasConflict = saveState === "conflict";

  useEffect(() => {
    stateRef.current = state;
    savedRevisionRef.current = savedRevision;
  }, [savedRevision, state]);

  useEffect(() => {
    saveActionRef.current = saveNow;
  }, [saveNow]);

  useEffect(() => {
    if (!dirty || hasConflict) return;
    const timeout = window.setTimeout(() => {
      void saveActionRef.current();
    }, 1500);
    return () => window.clearTimeout(timeout);
  }, [dirty, hasConflict, state.revision]);

  useEffect(() => {
    if (!dirty) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      if (skipUnloadWarningRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [dirty]);

  useEffect(() => {
    const textarea = commentRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [currentNode?.comment]);

  const selectFirst = useCallback(() => dispatch({ type: "select", path: null }), []);
  const movePrevious = useCallback(() => {
    if (state.currentPath) {
      dispatch({
        type: "select",
        path: getPreviousPath(state.tree, state.currentPath),
      });
    }
  }, [state.currentPath, state.tree]);
  const moveNext = useCallback(() => {
    if (state.currentPath === null) {
      dispatch({ type: "select", path: firstPath });
    } else {
      const next = getNextPath(state.tree, state.currentPath);
      if (next) dispatch({ type: "select", path: next });
    }
  }, [firstPath, state.currentPath, state.tree]);

  const moveVariation = useCallback(
    (direction: "up" | "down") => {
      if (!state.currentPath || !nextNode) return;
      if (state.currentPath.length >= 3) {
        const linePath = state.currentPath.slice(0, -1);
        const parentLinePath = linePath.slice(0, -2);
        const anchorIndex = linePath[linePath.length - 2];
        const variationIndex = linePath[linePath.length - 1];
        const anchor = getNodeForPath(state.tree, [
          ...parentLinePath,
          anchorIndex,
        ]);
        const siblingIndex = variationIndex + (direction === "up" ? -1 : 1);
        const sibling = anchor?.variations[siblingIndex];
        if (sibling) {
          const moveIndex = Math.min(
            state.currentPath[state.currentPath.length - 1],
            sibling.length - 1,
          );
          dispatch({
            type: "select",
            path: [
              ...parentLinePath,
              anchorIndex,
              siblingIndex,
              moveIndex,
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
      if (direction === "down" && nextNode.variations.length > 0) {
        dispatch({
          type: "select",
          path: [...state.currentPath, 0, 0],
        });
      }
    },
    [nextNode, state.currentPath, state.tree],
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
        dispatch({ type: event.shiftKey ? "redo" : "undo" });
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
          selectFirst();
          break;
        case "End":
          event.preventDefault();
          if (lastPath) dispatch({ type: "select", path: lastPath });
          break;
        case "f":
        case "F":
          event.preventDefault();
          dispatch({ type: "flip" });
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lastPath, moveNext, movePrevious, moveVariation, selectFirst]);

  function onBoardMove(from: Square, to: Square): boolean {
    const result = playEditorMove(
      state.tree,
      state.currentPath,
      from,
      to,
    );
    if (result.kind === "promotion") {
      setPromotion({ from, to, choices: result.choices });
      return false;
    }
    if (result.kind === "unchanged") return false;
    setPromotion(null);
    dispatch({ type: "play", from, to });
    return true;
  }

  function choosePromotion(piece: PieceSymbol) {
    if (!promotion) return;
    dispatch({
      type: "play",
      from: promotion.from,
      to: promotion.to,
      promotion: piece,
    });
    setPromotion(null);
  }

  function addDrawing(
    kind: "arrow" | "highlight",
    from: Square,
    to: Square | null,
    color: PgnAnnotationColor,
  ) {
    if (!currentNode || !state.currentPath) return;
    const arrows = [...currentNode.arrows];
    const highlights = [...currentNode.highlights];
    if (kind === "arrow" && to) {
      const index = arrows.findIndex(
        (arrow) => arrow.from === from && arrow.to === to,
      );
      if (index >= 0 && arrows[index].color === color) {
        arrows.splice(index, 1);
      } else {
        if (index >= 0) arrows.splice(index, 1);
        arrows.push({ from, to, color });
      }
    } else if (kind === "highlight") {
      const index = highlights.findIndex(
        (highlight) => highlight.square === from,
      );
      if (index >= 0 && highlights[index].color === color) {
        highlights.splice(index, 1);
      } else {
        if (index >= 0) highlights.splice(index, 1);
        highlights.push({ square: from, color });
      }
    }
    dispatch({ type: "annotations", arrows, highlights });
  }

  function downloadPgn(scope: "chapter" | "study") {
    setDownloadError("");
    try {
      let contents = treeToPgn(state.tree);
      let filename = `${chapter.title}.pgn`;
      if (scope === "study") {
        const allChapters = chapters.map((item) => {
          if (item.id === chapter.id) return contents;
          const parsed = parsePgn(item.pgn);
          if (!parsed.ok) {
            throw new Error(`Could not export "${item.title}": ${parsed.error}`);
          }
          return treeToPgn(parsed.tree);
        });
        contents = allChapters.join("\n\n");
        filename = `${studyTitle} - all chapters.pgn`;
      }
      const safeFilename = filename.replace(/[<>:"/\\|?*\x00-\x1f]/g, "-");
      const url = URL.createObjectURL(
        new Blob([contents], { type: "application/x-chess-pgn;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = safeFilename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      setDownloadError(
        error instanceof Error ? error.message : "Could not download PGN.",
      );
    }
  }

  const isInVariation = (state.currentPath?.length ?? 0) >= 3;
  const canPromote =
    isInVariation || (currentNode?.variations.length ?? 0) > 0;
  const displayedShapes = getPgnNodeShapes(currentNode);
  const navigationControls = (
    <>
      <button
        type="button"
        aria-label="First move"
        onClick={selectFirst}
        disabled={!state.currentPath}
        className={navigationButton}
      >
        |&lt;
      </button>
      <button
        type="button"
        aria-label="Previous move"
        onClick={movePrevious}
        disabled={!state.currentPath}
        className={navigationButton}
      >
        &lt;
      </button>
      <button
        type="button"
        aria-label="Next move"
        onClick={moveNext}
        disabled={!nextPath}
        className={`${navigationButton} bg-accent font-semibold text-accent-text`}
      >
        &gt;
      </button>
      <button
        type="button"
        aria-label="Last move"
        onClick={() => lastPath && dispatch({ type: "select", path: lastPath })}
        disabled={!lastPath || isLastMainMove}
        className={navigationButton}
      >
        &gt;|
      </button>
    </>
  );

  return (
    <section className="pgn-editor min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <h1 className="truncate text-xl font-semibold">{chapter.title}</h1>
          <span
            role="status"
            className="whitespace-nowrap text-sm text-text-muted"
          >
            {saveState === "saved" && (dirty ? "Saving..." : "Saved")}
            {saveState === "saving" && "Saving..."}
            {saveState === "error" && (
              <button
                type="button"
                onClick={() => void saveActionRef.current()}
                className="min-h-11 rounded px-2 text-text underline outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Could not save. Retry
              </button>
            )}
            {saveState === "conflict" && (
              <span className="flex flex-wrap items-center gap-2 text-text">
                This chapter changed somewhere else. Reload to continue.
                <button
                  type="button"
                  onClick={() => {
                    skipUnloadWarningRef.current = true;
                    window.location.reload();
                  }}
                  className="min-h-11 rounded px-2 underline outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Reload
                </button>
              </span>
            )}
          </span>
          <nav
            aria-label="Move navigation"
            className="pgn-editor-toolbar-navigation hidden shrink-0 items-center gap-0 xl:flex"
          >
            {navigationControls}
          </nav>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SessionStartDialog
            studies={[{ id: studyId, title: studyTitle, chapterId: chapter.id }]}
            students={sessionStudents}
            triggerLabel="Session mode"
          />
          <button
            type="button"
            aria-label={`Flip board. Current orientation: ${state.orientation}`}
            onClick={() => dispatch({ type: "flip" })}
            className={toolbarButton}
          >
            Flip board
          </button>
          <button
            type="button"
            onClick={() => downloadPgn("chapter")}
            className={toolbarButton}
          >
            Download PGN
          </button>
          <button
            type="button"
            onClick={() => downloadPgn("study")}
            className={toolbarButton}
          >
            Download study PGN
          </button>
          <div className="relative">
            <button
              type="button"
              aria-expanded={keyboardOpen}
              onClick={() => setKeyboardOpen(!keyboardOpen)}
              className={toolbarButton}
            >
              Keyboard
            </button>
            {keyboardOpen && (
              <div
                role="dialog"
                aria-label="Keyboard shortcuts"
                className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-border bg-panel p-4 text-sm text-text-soft shadow-xl"
              >
                <p>Left / Right — previous / next move</p>
                <p>Up / Down — switch variations</p>
                <p>Home / End — first / last move</p>
                <p>F — flip board</p>
                <p>Ctrl+Z / Ctrl+Shift+Z — undo / redo</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {saveError && saveState !== "conflict" && (
        <p role="alert" className="mb-3 text-sm text-text">
          {saveError}
        </p>
      )}
      {downloadError && (
        <p role="alert" className="mb-3 text-sm text-text">
          {downloadError}
        </p>
      )}

      <div className="pgn-viewer-layout pgn-editor-layout">
        <div className="pgn-viewer-board">
          <div className="w-full">
            <BoardDisplayOptions
              options={boardOptions}
              onChange={setBoardOptions}
            />
            <BoardStage
              orientation={state.orientation}
              evaluation={engineEnabled ? evaluation?.score : null}
            >
              <ChessBoard
                fen={
                  state.currentPath
                    ? currentNode?.fen ?? state.tree.initialFen
                    : state.tree.initialFen
                }
                orientation={state.orientation}
                lastMove={
                  currentNode ? [currentNode.from, currentNode.to] : undefined
                }
                annotationSquare={currentNode?.to}
                moveAnnotation={getMoveQualitySymbol(currentNode?.nags)}
                showMoveAnnotations={boardOptions.moveAnnotations}
                showCoordinates={boardOptions.coordinates}
                shapes={displayedShapes}
                legalDests={legalDests}
                drawingTool={
                  activeTool === "arrow" || activeTool === "highlight"
                    ? activeTool
                    : null
                }
                drawingColor={drawingColor}
                onMove={onBoardMove}
                onDraw={addDrawing}
                viewOnly={false}
              />
            </BoardStage>
            {promotion && (
              <div
                role="group"
                aria-label="Choose promotion piece"
                className="mt-3 flex justify-center gap-2"
              >
                {promotion.choices.map((piece) => (
                  <button
                    key={piece}
                    type="button"
                    aria-label={`Promote to ${PROMOTION_LABELS[piece]}`}
                    onClick={() => choosePromotion(piece)}
                    className={toolbarButton}
                  >
                    {piece.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
            <nav
              aria-label="Move navigation"
              className="pgn-viewer-navigation pgn-editor-bottom-navigation mt-4 flex items-center justify-center gap-3"
            >
              {navigationControls}
            </nav>
          </div>
        </div>

        <aside className="pgn-viewer-aside pgn-editor-aside">
          <section aria-label="Annotation tools" className={panelClass}>
            <div className="grid grid-cols-3 gap-2">
              <ToolButton
                label="Arrow"
                active={activeTool === "arrow"}
                onClick={() =>
                  setActiveTool(activeTool === "arrow" ? null : "arrow")
                }
              />
              <ToolButton
                label="Highlight"
                active={activeTool === "highlight"}
                onClick={() =>
                  setActiveTool(
                    activeTool === "highlight" ? null : "highlight",
                  )
                }
              />
              <ToolButton
                label="Symbol"
                active={activeTool === "symbol"}
                onClick={() =>
                  setActiveTool(activeTool === "symbol" ? null : "symbol")
                }
              />
            </div>
            {(activeTool === "arrow" || activeTool === "highlight") && (
              <div
                role="group"
                aria-label="Annotation color"
                className="mt-3 flex gap-2"
              >
                {COLORS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    aria-label={`${color.label} annotation color`}
                    aria-pressed={drawingColor === color.value}
                    onClick={() => setDrawingColor(color.value)}
                    className={`min-h-11 flex-1 rounded-lg border outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      drawingColor === color.value
                        ? "border-text"
                        : "border-border"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="mx-auto block h-5 w-5 rounded-full"
                      style={{ backgroundColor: colorSwatch(color.value) }}
                    />
                  </button>
                ))}
              </div>
            )}
            {activeTool === "symbol" && currentNode && (
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  ...MOVE_QUALITY_ANNOTATIONS,
                  ...POSITION_ANNOTATIONS,
                ].map(({ symbol, nag }) => (
                  <button
                    key={nag}
                    type="button"
                    aria-label={`Toggle ${symbol} annotation`}
                    aria-pressed={currentNode.nags.includes(nag)}
                    onClick={() => dispatch({ type: "toggle-nag", nag })}
                    className={`${toolbarButton} min-w-11 px-2 font-mono`}
                  >
                    {symbol}
                  </button>
                ))}
              </div>
            )}
          </section>

          <EnginePanel
            fen={currentNode?.fen ?? state.tree.initialFen}
            enabled={engineEnabled}
            onEnabledChange={setEngineEnabled}
            onPrimaryLineChange={setEvaluation}
          />

          <section aria-label="Move list">
            <MoveList
              tree={state.tree}
              currentPath={state.currentPath}
              onSelect={(path) => dispatch({ type: "select", path })}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!state.currentPath}
                onClick={() => dispatch({ type: "delete-from-here" })}
                className={toolbarButton}
              >
                Delete from here
              </button>
              {canPromote && (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: "promote-variation",
                      variationIndex: isInVariation ? undefined : 0,
                    })
                  }
                  className={toolbarButton}
                >
                  {isInVariation ? "Make main line" : "Promote variation"}
                </button>
              )}
              <button
                type="button"
                disabled={!state.undoStack.length}
                onClick={() => dispatch({ type: "undo" })}
                className={toolbarButton}
              >
                Undo
              </button>
              <button
                type="button"
                disabled={!state.redoStack.length}
                onClick={() => dispatch({ type: "redo" })}
                className={toolbarButton}
              >
                Redo
              </button>
            </div>
          </section>

          <section className={panelClass}>
            <label
              htmlFor="move-comment"
              className="text-xs font-semibold uppercase tracking-wider text-text-muted"
            >
              {currentNode ? `Comment on ${currentNode.san}` : "Move comment"}
            </label>
            <textarea
              ref={commentRef}
              id="move-comment"
              maxLength={5000}
              disabled={!currentNode}
              value={currentNode?.comment ?? ""}
              onChange={(event) => {
                dispatch({ type: "comment", value: event.target.value });
                event.currentTarget.style.height = "auto";
                event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`;
              }}
              placeholder="Select a move to add a comment."
              className="mt-3 min-h-28 w-full resize-none overflow-hidden rounded-lg border border-border bg-background p-3 text-[15px] leading-6 text-text-soft outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-70"
            />
            <p className="mt-1 text-right text-xs text-text-muted">
              {currentNode?.comment.length ?? 0}/5000
            </p>
          </section>

        </aside>
      </div>
    </section>
  );
}

function ToolButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 rounded-lg px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        active ? "bg-accent text-accent-text" : "bg-panel-2 text-text"
      }`}
    >
      {label}
    </button>
  );
}

function colorSwatch(color: PgnAnnotationColor): string {
  switch (color) {
    case "green":
      return "#4fb3a3";
    case "red":
      return "#6b2f2f";
    case "yellow":
      return "#e8a33d";
    case "blue":
      return "#7c8bb4";
  }
}

const toolbarButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-panel-2 px-3 text-sm text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";

const navigationButton =
  "h-11 min-w-11 rounded-lg bg-panel-2 px-4 text-lg text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";

const panelClass = "rounded-xl border border-border bg-panel p-4 sm:p-5";
