"use client";

import { useEffect, useId, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Color, PieceSymbol, Square } from "chess.js";
import ChessBoard from "@/src/components/board/ChessBoard";
import Button, { ButtonLink } from "@/src/components/ui/Button";
import Dialog from "@/src/components/ui/Dialog";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { InlineError } from "@/src/components/coach/studies/StudiesDialogs";
import { defaultPieces, type PositionDataType } from "@/src/lib/board/board";
import {
  buildPositionFen,
  clearPiecesOfColor,
  createEmptyPosition,
  getCastlingEligibility,
  getEnPassantSquares,
  normalizeCastlingRights,
  parsePositionFen,
  POSITION_PRESETS,
  validatePosition,
  type CastlingRight,
  type EditablePosition,
  type PositionPiece,
} from "@/src/lib/chess/position";
import {
  createPositionChapterAction,
  type CreatePositionChapterInput,
} from "@/src/lib/data/position-actions";
import {
  startLiveFromPosition,
} from "@/src/lib/data/live-session-actions";
import type { CoachLiveSessionSummary } from "@/src/lib/data/live-sessions";
import { broadcastLiveSessionStarted } from "@/src/lib/live/channel";
import { getLiveSessionHref } from "@/src/lib/live/routes";

type EditorTool =
  | { kind: "move" }
  | { kind: "erase" }
  | { kind: "place"; piece: PositionPiece };

interface PositionEditorProps {
  initialFen: string;
  initialOrientation: "white" | "black";
  initialFenError: string;
  returnTo: string | null;
  initialStudyId: string;
  studies: { id: string; title: string }[];
  categories: { id: string; name: string }[];
  students: { id: string; full_name: string | null }[];
  activeSession: CoachLiveSessionSummary | null;
}

const PIECE_ORDER: PieceSymbol[] = ["k", "q", "r", "b", "n", "p"];
const CASTLING_ROWS: { color: Color; label: string; rights: [CastlingRight, CastlingRight] }[] = [
  { color: "w", label: "White", rights: ["K", "Q"] },
  { color: "b", label: "Black", rights: ["k", "q"] },
];

export default function PositionEditor({
  initialFen,
  initialOrientation,
  initialFenError,
  returnTo,
  initialStudyId,
  studies,
  categories,
  students,
  activeSession,
}: PositionEditorProps) {
  const router = useRouter();
  const studentGroupId = useId();
  const initialParse = parsePositionFen(initialFen);
  const initialPosition = initialParse.ok
    ? { ...initialParse.position, orientation: initialOrientation }
    : { ...createEmptyPosition(), orientation: initialOrientation };
  const [position, setPosition] = useState<EditablePosition>(initialPosition);
  const [history, setHistory] = useState<{
    past: EditablePosition[];
    future: EditablePosition[];
  }>({ past: [], future: [] });
  const [tool, setTool] = useState<EditorTool>({ kind: "move" });
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [fenDraft, setFenDraft] = useState("");
  const [fenError, setFenError] = useState(initialFenError);
  const [showFenInput, setShowFenInput] = useState(false);
  const [showChapterDialog, setShowChapterDialog] = useState(false);
  const [showLiveDialog, setShowLiveDialog] = useState(false);
  const [chapterStudyId, setChapterStudyId] = useState(
    initialStudyId || studies[0]?.id || "new",
  );
  const [chapterCategoryId, setChapterCategoryId] = useState(categories[0]?.id ?? "");
  const [chapterTitle, setChapterTitle] = useState("Position study");
  const [chapterOrientation, setChapterOrientation] = useState<"white" | "black">("white");
  const [newStudyTitle, setNewStudyTitle] = useState("");
  const [openChapterEditor, setOpenChapterEditor] = useState(false);
  const [chapterError, setChapterError] = useState("");
  const [chapterMessage, setChapterMessage] = useState("");
  const [liveStudentId, setLiveStudentId] = useState(students[0]?.id ?? "");
  const [liveError, setLiveError] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const fen = buildPositionFen(position);
  const validationErrors = useMemo(() => validatePosition(position), [position]);
  const isValid = validationErrors.length === 0;
  const isDirty =
    fen !== initialFen ||
    position.orientation !== initialPosition.orientation ||
    (showFenInput && fenDraft.trim() !== fen);
  const boardPosition = useMemo<PositionDataType>(() => {
    const pieces: PositionDataType = {};
    for (const [square, piece] of Object.entries(position.board)) {
      if (piece) pieces[square] = { pieceType: `${piece.color}${piece.type.toUpperCase()}` };
    }
    return pieces;
  }, [position.board]);
  const castlingEligibility = getCastlingEligibility(position);
  const enPassantSquares = getEnPassantSquares(position);
  const topColor: Color = position.orientation === "white" ? "b" : "w";
  const bottomColor: Color = topColor === "w" ? "b" : "w";

  useEffect(() => {
    if (!isDirty) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const confirmInternalNavigation = (event: globalThis.MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === "_blank") return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (destination.pathname === window.location.pathname && destination.search === window.location.search) return;
      if (!window.confirm("Leave without saving this position?")) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    const handleHistoryShortcut = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }
      const undoShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z";
      const redoShortcut =
        ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "z") ||
        (event.ctrlKey && event.key.toLowerCase() === "y");
      if (redoShortcut) {
        event.preventDefault();
        const next = history.future[0];
        if (next) {
          setHistory((current) => ({
            past: [...current.past, position],
            future: current.future.slice(1),
          }));
          setPosition(next);
          setSelectedSquare(null);
          setFenError("");
        }
      } else if (undoShortcut) {
        event.preventDefault();
        const previous = history.past.at(-1);
        if (previous) {
          setHistory((current) => ({
            past: current.past.slice(0, -1),
            future: [position, ...current.future],
          }));
          setPosition(previous);
          setSelectedSquare(null);
          setFenError("");
        }
      }
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    document.addEventListener("click", confirmInternalNavigation, true);
    document.addEventListener("keydown", handleHistoryShortcut);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeUnload);
      document.removeEventListener("click", confirmInternalNavigation, true);
      document.removeEventListener("keydown", handleHistoryShortcut);
    };
  }, [isDirty, history, position]);

  function commitPosition(next: EditablePosition) {
    setHistory((current) => ({
      past: [...current.past, position].slice(-100),
      future: [],
    }));
    setPosition(next);
    setFenError("");
    setSelectedSquare(null);
  }

  function editSquare(square: Square, pieceType: string | null) {
    if (tool.kind === "place") {
      const existing = position.board[square];
      if (existing?.color === tool.piece.color && existing.type === tool.piece.type) {
        removePiece(square);
        return;
      }
      placePiece(square, tool.piece);
      return;
    }
    if (tool.kind === "erase") {
      removePiece(square);
      return;
    }
    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null);
        return;
      }
      movePiece(selectedSquare, square);
      return;
    }
    if (pieceType) setSelectedSquare(square);
  }

  function placePiece(square: Square, piece: PositionPiece): boolean {
    const nextBoard = { ...position.board, [square]: piece };
    const next = normalizeCastlingRights({ ...position, board: nextBoard });
    commitPosition(next);
    return true;
  }

  function movePiece(from: Square, to: Square): boolean {
    const piece = position.board[from];
    if (!piece || from === to) return false;
    const nextBoard = { ...position.board };
    delete nextBoard[from];
    nextBoard[to] = piece;
    commitPosition(normalizeCastlingRights({ ...position, board: nextBoard }));
    return true;
  }

  function removePiece(square: Square): boolean {
    if (!position.board[square]) return false;
    const nextBoard = { ...position.board };
    delete nextBoard[square];
    commitPosition(normalizeCastlingRights({ ...position, board: nextBoard }));
    return true;
  }

  function placePalettePiece(square: Square, piece: PositionPiece) {
    placePiece(square, piece);
  }

  function clearColor(color: Color) {
    if (!Object.values(position.board).some((piece) => piece?.color === color)) return;
    commitPosition(clearPiecesOfColor(position, color));
  }

  function undo() {
    const previous = history.past.at(-1);
    if (!previous) return;
    setHistory((current) => ({
      past: current.past.slice(0, -1),
      future: [position, ...current.future],
    }));
    setPosition(previous);
    setSelectedSquare(null);
    setFenError("");
  }

  function redo() {
    const next = history.future[0];
    if (!next) return;
    setHistory((current) => ({
      past: [...current.past, position],
      future: current.future.slice(1),
    }));
    setPosition(next);
    setSelectedSquare(null);
    setFenError("");
  }

  function applyFen() {
    const parsed = parsePositionFen(fenDraft);
    if (!parsed.ok) {
      setFenError(parsed.error);
      return;
    }
    commitPosition({ ...parsed.position, orientation: position.orientation });
    setFenDraft("");
    setShowFenInput(false);
  }

  function loadPreset(presetFen: string) {
    const parsed = parsePositionFen(presetFen);
    if (!parsed.ok) return;
    commitPosition({ ...parsed.position, orientation: position.orientation });
  }

  function setCastlingRight(right: CastlingRight, enabled: boolean) {
    const nextRights = enabled
      ? [...position.castlingRights, right]
      : position.castlingRights.filter((current) => current !== right);
    commitPosition({ ...position, castlingRights: nextRights });
  }

  function setSideToMove(color: Color) {
    commitPosition({
      ...position,
      turn: color,
      enPassantSquare: null,
    });
  }

  async function copyFen() {
    try {
      await navigator.clipboard.writeText(fen);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setFenError("Could not copy the FEN. Select and copy the text instead.");
    }
  }

  function saveChapter() {
    setChapterError("");
    setChapterMessage("");
    if (!isValid) {
      setChapterError("Fix the position warnings before saving this chapter.");
      return;
    }
    const input: CreatePositionChapterInput = {
      title: chapterTitle,
      fen,
      orientation: chapterOrientation,
      ...(chapterStudyId === "new"
        ? { studyTitle: newStudyTitle, categoryId: chapterCategoryId }
        : { studyId: chapterStudyId }),
    };
    startTransition(async () => {
      try {
        const result = await createPositionChapterAction(input);
        if (result.error || !result.studyId || !result.chapterId) {
          setChapterError(result.error ?? "Could not add this position as a chapter.");
          return;
        }
        if (openChapterEditor) {
          router.push(`/studies/${result.studyId}/edit?chapter=${result.chapterId}`);
          return;
        }
        setChapterMessage("Position added as a chapter.");
        setShowChapterDialog(false);
        router.refresh();
      } catch (error) {
        setChapterError(error instanceof Error ? error.message : "Could not save this chapter.");
      }
    });
  }

  function startLive() {
    setLiveError("");
    if (!isValid) {
      setLiveError("Fix the position warnings before starting a live session.");
      return;
    }
    startTransition(async () => {
      try {
        const result = await startLiveFromPosition(fen, position.orientation, liveStudentId);
        if (result.error || !result.url) {
          setLiveError(result.error ?? "Could not start the live session.");
          return;
        }
        if (result.sessionId) {
          try {
            await broadcastLiveSessionStarted(liveStudentId, result.sessionId);
          } catch {
            console.error("Could not notify the student about the live session.");
          }
        }
        router.push(result.url);
      } catch (error) {
        setLiveError(error instanceof Error ? error.message : "Could not start the live session.");
      }
    });
  }

  function flipBoard() {
    commitPosition({
      ...position,
      orientation: position.orientation === "white" ? "black" : "white",
    });
  }

  const exerciseHref = `/exercises/new?fen=${encodeURIComponent(fen)}`;
  const analysisHref = `/analysis?fen=${encodeURIComponent(fen)}`;
  const returnHref = returnTo ? appendPosition(returnTo, fen, position.orientation) : "/studies";

  return (
    <main className="position-editor-page">
      <header className="position-editor-header">
        <div className="position-editor-heading">
          <Breadcrumbs
            className="position-editor-breadcrumbs"
            items={[{ label: "Board editor" }]}
          />
          <h1>Board editor</h1>
          <p>Set up any position, then turn it into an exercise or a chapter.</p>
        </div>
        {returnTo && (
          <ButtonLink href={returnHref} variant="ghost" size="44">
            Return to editor
          </ButtonLink>
        )}
      </header>

      <div className="position-editor-workspace">
        <section className="position-editor-board-column" aria-label="Position board and pieces">
          <div className="position-editor-palette" aria-label={`${topColor === "w" ? "White" : "Black"} pieces`}>
            <PiecePalette
              color={topColor}
              selectedTool={tool}
              onClearColor={clearColor}
              onSelectTool={(nextTool) => {
                setTool(nextTool);
                setSelectedSquare(null);
              }}
            />
          </div>
          <div className="position-editor-board-wrap">
            <ChessBoard
              fen={fen}
              orientation={position.orientation}
              symbolsHostId="position-editor-symbols"
              viewOnly={false}
              editMode
              editablePosition={boardPosition}
              onEditSquareClick={editSquare}
              onEditPieceDrop={movePiece}
              onEditRemovePiece={removePiece}
              onPalettePieceDrop={placePalettePiece}
            />
          </div>
          <div className="position-editor-palette" aria-label={`${bottomColor === "w" ? "White" : "Black"} pieces`}>
            <PiecePalette
              color={bottomColor}
              selectedTool={tool}
              onClearColor={clearColor}
              onSelectTool={(nextTool) => {
                setTool(nextTool);
                setSelectedSquare(null);
              }}
            />
          </div>
        </section>

        <aside className="position-editor-sidebar" aria-label="Position settings">
          <section className="position-editor-panel">
            <h2>Position</h2>
            <label className="position-editor-field">
              <span>Side to move</span>
              <select
                value={position.turn}
                onChange={(event) => setSideToMove(event.target.value as Color)}
                className="position-editor-input"
              >
                <option value="w">White to play</option>
                <option value="b">Black to play</option>
              </select>
            </label>
            <h3>Castling rights</h3>
            <div className="position-editor-castling">
              {CASTLING_ROWS.map(({ color, label, rights }) => (
                <div key={color} className="position-editor-castling-row">
                  <span>{label}</span>
                  {rights.map((right, index) => {
                    const checked = position.castlingRights.includes(right);
                    return (
                      <label key={right} className="position-editor-checkbox">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!checked && !castlingEligibility[right]}
                          onChange={(event) => setCastlingRight(right, event.target.checked)}
                        />
                        <span>{index === 0 ? "O-O" : "O-O-O"}</span>
                      </label>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="position-editor-muted">Castling is available only when the king and rook are on their starting squares.</p>
            <h3>En passant</h3>
            <label className="position-editor-field">
              <span className="sr-only">En passant target square</span>
              <select
                value={position.enPassantSquare && enPassantSquares.includes(position.enPassantSquare) ? position.enPassantSquare : ""}
                onChange={(event) => commitPosition({
                  ...position,
                  enPassantSquare: (event.target.value || null) as Square | null,
                })}
                className="position-editor-input"
              >
                <option value="">None</option>
                {enPassantSquares.map((square) => <option key={square} value={square}>{square}</option>)}
              </select>
            </label>
            {position.enPassantSquare && !enPassantSquares.includes(position.enPassantSquare) && (
              <Button
                variant="ghost"
                size="40"
                onClick={() => commitPosition({ ...position, enPassantSquare: null })}
              >
                Clear inconsistent en passant field
              </Button>
            )}
          </section>

          <section className="position-editor-panel">
            <h2>Set the board</h2>
            <label className="position-editor-field">
              <span className="sr-only">Choose a starting point</span>
              <select
                value=""
                onChange={(event) => {
                  if (event.target.value === "from-fen") {
                    setShowFenInput(true);
                    setFenDraft(fen);
                    setFenError("");
                  } else {
                    loadPreset(event.target.value);
                  }
                }}
                className="position-editor-input"
              >
                <option value="" disabled>Choose a starting point</option>
                {POSITION_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.fen}>{preset.label}</option>
                ))}
                <option value="from-fen">From FEN</option>
              </select>
            </label>
            <div className="position-editor-inline-actions">
              <Button variant="secondary" size="40" onClick={() => loadPreset(POSITION_PRESETS[0].fen)}>Starting position</Button>
              <Button variant="secondary" size="40" onClick={() => loadPreset(POSITION_PRESETS[1].fen)}>Clear board</Button>
              <Button variant="secondary" size="40" onClick={flipBoard}>Flip board</Button>
              <Button variant="secondary" size="40" onClick={() => {
                setShowFenInput((shown) => !shown);
                setFenDraft(fen);
                setFenError("");
              }}>Paste FEN</Button>
            </div>
            <div className="position-editor-history">
              <Button variant="ghost" size="40" onClick={undo} disabled={history.past.length === 0}>Undo</Button>
              <Button variant="ghost" size="40" onClick={redo} disabled={history.future.length === 0}>Redo</Button>
            </div>
            {showFenInput && (
              <div className="position-editor-paste">
                <label className="position-editor-field">
                  <span>Paste a FEN</span>
                  <input value={fenDraft} onChange={(event) => setFenDraft(event.target.value)} maxLength={128} autoComplete="off" className="position-editor-input font-mono" />
                </label>
                <Button size="40" onClick={applyFen}>Set position</Button>
              </div>
            )}
            {fenError && <p role="alert" className="position-editor-error">{fenError}</p>}
          </section>

          <section className="position-editor-panel">
            <div className="position-editor-fen-heading">
              <h2>FEN</h2>
              <span className={`position-editor-status${isValid ? " position-editor-status--valid" : ""}`}>
                {isValid ? "Legal position" : "Position needs attention"}
              </span>
            </div>
            <div className="position-editor-fen-row">
              <input aria-label="Current FEN" readOnly value={fen} className="position-editor-input font-mono" />
              <Button variant="secondary" size="40" onClick={copyFen}>{copied ? "Copied" : "Copy"}</Button>
            </div>
            {!isValid && (
              <ul className="position-editor-validation-list" aria-live="polite">
                {validationErrors.map((error) => <li key={error}>{error}</li>)}
              </ul>
            )}
          </section>

          <section className="position-editor-use-panel">
            <h2>Use this position</h2>
            <ButtonLink href={exerciseHref} disabled={!isValid} size="44">
              Create an exercise from here
            </ButtonLink>
            <Button
              variant="secondary"
              size="44"
              disabled={!isValid}
              onClick={() => {
                setChapterOrientation(position.orientation);
                setChapterError("");
                setChapterMessage("");
                setShowChapterDialog(true);
              }}
            >
              Add to a study as a chapter
            </Button>
            <ButtonLink href={analysisHref} variant="secondary" disabled={!isValid} size="44">
              Analysis board (private)
            </ButtonLink>
            <Button
              variant="secondary"
              size="44"
              disabled={!isValid || students.length === 0}
              onClick={() => {
                setLiveError("");
                setShowLiveDialog(true);
              }}
            >
              Teach live from here
            </Button>
          </section>

          {chapterMessage && <p role="status" className="position-editor-success">{chapterMessage}</p>}
        </aside>
      </div>

      <Dialog
        open={showChapterDialog}
        onOpenChange={setShowChapterDialog}
        title="Add as a chapter"
        className="position-editor-dialog"
      >
        <div className="position-editor-dialog-body">
          <p className="position-editor-dialog-description">
            This position becomes the starting position of a new chapter. You can then record moves, comments and arrows.
          </p>
          {chapterError && <InlineError>{chapterError}</InlineError>}
          <label className="position-editor-field">
            <span>Destination</span>
            <select
              value={chapterStudyId}
              onChange={(event) => setChapterStudyId(event.target.value)}
              className="position-editor-input"
            >
              {studies.map((study) => <option key={study.id} value={study.id}>{study.title}</option>)}
              <option value="new">Create a new study</option>
            </select>
          </label>
          {chapterStudyId === "new" && (
            <>
              <label className="position-editor-field">
                <span>Study title</span>
                <input
                  value={newStudyTitle}
                  onChange={(event) => setNewStudyTitle(event.target.value)}
                  maxLength={120}
                  required
                  className="position-editor-input"
                />
              </label>
              <label className="position-editor-field">
                <span>Category</span>
                <select
                  value={chapterCategoryId}
                  onChange={(event) => setChapterCategoryId(event.target.value)}
                  className="position-editor-input"
                >
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
            </>
          )}
          <label className="position-editor-field">
            <span>Chapter title</span>
            <input
              value={chapterTitle}
              onChange={(event) => setChapterTitle(event.target.value)}
              maxLength={120}
              required
              className="position-editor-input"
            />
          </label>
          <label className="position-editor-field">
            <span>Board orientation</span>
            <select
              value={chapterOrientation}
              onChange={(event) => setChapterOrientation(event.target.value as "white" | "black")}
              className="position-editor-input"
            >
              <option value="white">White at the bottom</option>
              <option value="black">Black at the bottom</option>
            </select>
          </label>
          <label className="position-editor-checkbox">
            <input
              type="checkbox"
              checked={openChapterEditor}
              onChange={(event) => setOpenChapterEditor(event.target.checked)}
            />
            <span>Open the chapter editor after adding</span>
          </label>
          <div className="position-editor-dialog-actions">
            <Button variant="secondary" size="44" onClick={() => setShowChapterDialog(false)}>Cancel</Button>
            <Button
              size="44"
              disabled={pending || !isValid || (chapterStudyId === "new" && (!chapterCategoryId || !newStudyTitle.trim()))}
              onClick={saveChapter}
            >
              {pending ? "Adding…" : "Add chapter"}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={showLiveDialog}
        onOpenChange={setShowLiveDialog}
        title="Teach this position live"
        className="position-editor-dialog"
      >
        <div className="position-editor-dialog-body">
          {activeSession && (
            <div className="position-editor-resume">
              <p>You already have a live session with {activeSession.studentName}.</p>
              <ButtonLink href={getLiveSessionHref(activeSession)} variant="secondary" size="44">
                Resume session
              </ButtonLink>
            </div>
          )}
          {liveError && <InlineError>{liveError}</InlineError>}
          {students.length ? (
            <fieldset className="position-editor-students">
              <legend>Select a student</legend>
              {students.map((student) => (
                <label key={student.id} className="position-editor-student-option">
                  <input
                    type="radio"
                    name={`position-student-${studentGroupId}`}
                    value={student.id}
                    checked={liveStudentId === student.id}
                    onChange={() => setLiveStudentId(student.id)}
                  />
                  <span>{student.full_name?.trim() || "Student"}</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <p>No students are available yet. Invite a student before starting a live session.</p>
          )}
          <p className="position-editor-muted">This position will be added to the student’s Lessons study.</p>
          <div className="position-editor-dialog-actions">
            <Button variant="secondary" size="44" onClick={() => setShowLiveDialog(false)}>Cancel</Button>
            <Button size="44" disabled={pending || !isValid || !liveStudentId} onClick={startLive}>
              {pending ? "Starting…" : "Start live session"}
            </Button>
          </div>
        </div>
      </Dialog>
    </main>
  );
}

function PiecePalette({
  color,
  selectedTool,
  onClearColor,
  onSelectTool,
}: {
  color: Color;
  selectedTool: EditorTool;
  onClearColor: (color: Color) => void;
  onSelectTool: (tool: EditorTool) => void;
}) {
  const name = color === "w" ? "White" : "Black";
  return (
    <div className="position-piece-palette" role="group" aria-label={`${name} pieces`}>
      <button
        type="button"
        aria-label="Select and move pieces"
        aria-pressed={selectedTool.kind === "move"}
        className="position-piece-palette__tool"
        onClick={() => onSelectTool({ kind: "move" })}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <path d="M5 3.5 19 15l-6 .8-3.1 5.2L5 3.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      </button>
      {PIECE_ORDER.map((type) => {
        const pieceType = `${color}${type.toUpperCase()}`;
        const PieceRenderer = defaultPieces[pieceType];
        const selected =
          selectedTool.kind === "place" &&
          selectedTool.piece.color === color &&
          selectedTool.piece.type === type;
        return (
          <button
            key={pieceType}
            type="button"
            draggable
            aria-label={`Place ${name.toLowerCase()} ${pieceName(type)}`}
            aria-pressed={selected}
            className="position-piece-palette__piece"
            onClick={() => onSelectTool({ kind: "place", piece: { color, type } })}
            onDragStart={(event) => {
              event.dataTransfer.setData("application/x-chess-piece", pieceType);
              event.dataTransfer.setData("text/plain", pieceType);
              event.dataTransfer.effectAllowed = "copy";
            }}
          >
            <span aria-hidden="true">{PieceRenderer ? <PieceRenderer /> : pieceType}</span>
          </button>
        );
      })}
      <button
        type="button"
        aria-label={`Clear ${name.toLowerCase()} pieces`}
        title={`Clear ${name.toLowerCase()} pieces`}
        className="position-piece-palette__tool position-piece-palette__tool--clear"
        onClick={() => onClearColor(color)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <path d="M8.2 4.5 10 2h3l2.1 3.7m2.1 3.7 2 3.1-1.5 2.6h-4.1m-4.3 0H5.6l-1.5-2.6 2-3.5M8.2 4.5h5.1m2.5 4.9 2.1 3.7m-9.2 0 2.1-3.7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        aria-label="Delete pieces"
        aria-pressed={selectedTool.kind === "erase"}
        className="position-piece-palette__tool position-piece-palette__tool--delete"
        onClick={() => onSelectTool({ kind: "erase" })}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <path d="M4.5 7h15M9 7V4.5h6V7m-8.5 0 1 13h9l1-13M10 10v7m4-7v7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}

function pieceName(piece: PieceSymbol): string {
  return {
    p: "pawn",
    n: "knight",
    b: "bishop",
    r: "rook",
    q: "queen",
    k: "king",
  }[piece];
}

function appendPosition(path: string, fen: string, orientation: "white" | "black"): string {
  const url = new URL(path, "https://chessstudy.invalid");
  url.searchParams.set("fen", fen);
  url.searchParams.set("orientation", orientation);
  return `${url.pathname}${url.search}${url.hash}`;
}