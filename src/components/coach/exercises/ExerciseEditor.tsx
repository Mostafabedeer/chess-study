"use client";

import { Chess, type PieceSymbol, type Square } from "chess.js";
import { useId, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import ChessBoard from "@/src/components/board/ChessBoard";
import Button, { ButtonLink } from "@/src/components/ui/Button";
import Card from "@/src/components/ui/Card";
import Dialog from "@/src/components/ui/Dialog";
import Field from "@/src/components/ui/Field";
import PageHeader from "@/src/components/ui/PageHeader";
import {
  getExercisePosition,
  getExerciseQuestion,
  getExerciseStartingPosition,
  getExerciseStartingPoint,
  getUciMove,
  isValidExerciseFen,
} from "@/src/lib/chess/exercises";
import {
  saveExerciseAction,
  type ExerciseSaveInput,
} from "@/src/lib/data/exercise-actions";
import type {
  ExerciseRow,
  ExerciseSolution,
  ExerciseSource,
} from "@/src/lib/data/exercises";

interface ExerciseEditorProps {
  exercise?: ExerciseRow;
  solution?: ExerciseSolution;
  initialFen?: string;
  initialLines?: string[][];
  initialSource?: ExerciseSource;
}

const EMPTY_LINE: string[] = [];

export default function ExerciseEditor({
  exercise,
  solution,
  initialFen,
  initialLines,
  initialSource,
}: ExerciseEditorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const hasExternalFen = initialFen !== undefined;
  const defaultFen = hasExternalFen ? initialFen! : exercise?.fen ?? initialFen ?? new Chess().fen();
  const initialStartingFen = hasExternalFen
    ? defaultFen
    : getExerciseStartingPosition(
        defaultFen,
        solution?.lines ?? [],
        exercise?.start_move_index ?? null,
      ) ?? defaultFen;
  const id = useId().replace(/:/g, "");
  const [startFen, setStartFen] = useState(defaultFen);
  const [fenDraft, setFenDraft] = useState(defaultFen);
  const [showFenInput, setShowFenInput] = useState(false);
  const [orientation, setOrientation] = useState<"white" | "black">(() =>
    new Chess(initialStartingFen).turn() === "b" ? "black" : "white",
  );
  const savedLines = hasExternalFen ? initialLines ?? [] : solution?.lines ?? initialLines ?? [];
  const [lines, setLines] = useState<string[][]>(() =>
    savedLines.length ? savedLines.map((line) => [...line]) : [[]],
  );
  const [activeLineIndex, setActiveLineIndex] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [title, setTitle] = useState(exercise?.title ?? "");
  const [question, setQuestion] = useState(() => {
    const savedQuestion = exercise?.question;
    return savedQuestion && savedQuestion !== getExerciseQuestion(defaultFen)
      ? savedQuestion
      : getExerciseQuestion(initialStartingFen);
  });
  const [tags, setTags] = useState(exercise?.tags ?? []);
  const [tagDraft, setTagDraft] = useState("");
  const [difficulty, setDifficulty] = useState(exercise?.difficulty ?? 3);
  const [hint, setHint] = useState(solution?.hint ?? "");
  const [explanation, setExplanation] = useState(solution?.explanation ?? "");
  const [acceptAnyCheckmate, setAcceptAnyCheckmate] = useState(
    solution?.accept_any_checkmate ?? false,
  );
  const [startMoveIndex, setStartMoveIndex] = useState<number | null>(
    hasExternalFen ? null : exercise?.start_move_index ?? null,
  );
  const [source, setSource] = useState<ExerciseSource>(
    exercise?.source ?? initialSource ?? { type: "manual" },
  );
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const activeLine = lines[activeLineIndex] ?? lines[0] ?? EMPTY_LINE;
  const currentFen = useMemo(
    () => getExercisePosition(startFen, activeLine.slice(0, cursor)) ?? startFen,
    [activeLine, cursor, startFen],
  );
  const studentColor = useMemo(() => {
    try {
      return new Chess(startFen).turn();
    } catch {
      return "w";
    }
  }, [startFen]);
  const returnTo = exercise
    ? `/exercises/${exercise.id}/edit`
    : source.type === "study"
      ? `/exercises/new?study=${encodeURIComponent(source.study_id ?? "")}&chapter=${encodeURIComponent(source.chapter_id ?? "")}`
      : pathname || "/exercises/new";
  const positionEditorHref = `/board-editor?fen=${encodeURIComponent(currentFen)}&returnTo=${encodeURIComponent(returnTo)}`;

  function movePiece(from: Square, to: Square, promotion?: PieceSymbol): boolean {
    let game: Chess;
    try {
      game = new Chess(currentFen);
      const move = game.move({
        from,
        to,
        ...(promotion ? { promotion } : {}),
      });
      if (!move) return false;
    } catch {
      return false;
    }

    const uci = getUciMove(from, to, promotion);
    const nextLine = [...activeLine.slice(0, cursor), uci];
    setLines((previous) => previous.map((line, index) => index === activeLineIndex ? nextLine : line));
    if (startMoveIndex !== null && cursor < startMoveIndex) setStartMoveIndex(null);
    setCursor(nextLine.length);
    return true;
  }

  function applyFen() {
    const nextFen = fenDraft.trim();
    if (!isValidExerciseFen(nextFen)) {
      setSaveError("Enter a valid chess position (FEN).");
      return;
    }
    if (question === getExerciseQuestion(startFen)) {
      setQuestion(getExerciseQuestion(nextFen));
    }
    const normalizedFen = new Chess(nextFen).fen();
    setStartFen(normalizedFen);
    setFenDraft(normalizedFen);
    setOrientation(new Chess(normalizedFen).turn() === "b" ? "black" : "white");
    setSource({ type: "manual" });
    setLines([[]]);
    setStartMoveIndex(null);
    setActiveLineIndex(0);
    setCursor(0);
    setSaveError("");
    setShowFenInput(false);
  }

  function setStartingMove(lineIndex: number, moveIndex: number) {
    const currentStartingFen = getExerciseStartingPosition(startFen, lines, startMoveIndex) ?? startFen;
    const startingPoint = getExerciseStartingPoint(startFen, lines, lineIndex, moveIndex);
    if (!startingPoint) return;

    setLines(startingPoint.lines);
    setActiveLineIndex(startingPoint.activeLineIndex);
    setStartMoveIndex(startingPoint.startMoveIndex);
    setCursor(startingPoint.startMoveIndex);
    const checkpointFen = getExerciseStartingPosition(
      startFen,
      startingPoint.lines,
      startingPoint.startMoveIndex,
    );
    if (checkpointFen) {
      setOrientation(new Chess(checkpointFen).turn() === "b" ? "black" : "white");
      if (question === getExerciseQuestion(currentStartingFen)) {
        setQuestion(getExerciseQuestion(checkpointFen));
      }
    }
    setSaveError("");
  }

  function addLine() {
    setLines((previous) => [...previous, []]);
    setActiveLineIndex(lines.length);
    setCursor(0);
    setStartMoveIndex(null);
  }

  function deleteLine(index: number) {
    if (lines.length <= 1) return;
    const nextLines = lines.filter((_, lineIndex) => lineIndex !== index);
    setLines(nextLines);
    setStartMoveIndex(null);
    const nextActive = index === activeLineIndex
      ? Math.max(0, index - 1)
      : activeLineIndex > index
        ? activeLineIndex - 1
        : activeLineIndex;
    setActiveLineIndex(nextActive);
    setCursor(nextLines[nextActive]?.length ?? 0);
  }

  function addDraftTags() {
    const newTags = tagDraft
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    if (newTags.length) {
      setTags((previous) => [...new Set([...previous, ...newTags])]);
    }
    setTagDraft("");
  }

  async function saveExercise() {
    setSaveError("");
    setSaving(true);
    const input: ExerciseSaveInput = {
      id: exercise?.id,
      fen: startFen,
      title,
      question,
      tags: [...tags, ...tagDraft.split(",")],
      difficulty,
      lines,
      startMoveIndex,
      acceptAnyCheckmate,
      hint,
      explanation,
      source,
    };
    try {
      const result = await saveExerciseAction(input);
      if (result.error) {
        setSaveError(result.error);
        return;
      }
      if (result.id) router.push("/exercises");
    } catch {
      setSaveError("Could not save this exercise. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title={exercise ? "Edit exercise" : "New exercise"}
        subtitle="Record the correct line from the student’s point of view."
      />
      <div className="exercise-editor-toolbar">
        <Button variant="secondary" size="40" onClick={() => setShowFenInput((open) => !open)}>
          Paste FEN
        </Button>
        <ButtonLink href={positionEditorHref} variant="secondary" size="40">
          Set up the position
        </ButtonLink>
        <ButtonLink href="/studies" variant="secondary" size="40" title="Open a study and choose Make exercise from this position">
          From a study position
        </ButtonLink>
        <Button variant="secondary" size="40" onClick={() => setOrientation((current) => current === "white" ? "black" : "white")}>
          Flip board
        </Button>
        {source.type === "study" && <span className="exercise-source-label">Position from a study</span>}
      </div>

      {showFenInput && (
        <div className="exercise-fen-paste">
          <Field
            label="Position FEN"
            inputProps={{
              value: fenDraft,
              onChange: (event) => setFenDraft(event.target.value),
              maxLength: 128,
              autoComplete: "off",
            }}
          />
          <Button size="40" onClick={applyFen}>Set position</Button>
        </div>
      )}

      <div className="exercise-editor-grid">
        <section className="exercise-editor-board-column" aria-label="Exercise position and solution board">
          <div className="exercise-editor-board">
            <ChessBoard
              fen={currentFen}
              orientation={orientation}
              symbolsHostId={`exercise-board-tools-${id}`}
              viewOnly={false}
              onMove={movePiece}
            />
          </div>
          <div id={`exercise-board-tools-${id}`} className="chess-board-symbol-host" />
          <div className="exercise-board-controls">
            <p>
              {currentFen === startFen
                ? `${studentColor === "w" ? "White" : "Black"} to move`
                : `${getCurrentTurn(currentFen) === studentColor ? "Student move" : "Automatic reply"}`}
            </p>
            <Button
              variant="ghost"
              size="40"
              disabled={cursor === 0}
              onClick={() => setCursor((position) => Math.max(0, position - 1))}
            >
              Undo move
            </Button>
            <Button
              variant="ghost"
              size="40"
              disabled={cursor >= activeLine.length}
              onClick={() => setCursor((position) => Math.min(activeLine.length, position + 1))}
            >
              Redo move
            </Button>
          </div>
        </section>

        <div className="exercise-editor-fields">
          <Card className="exercise-editor-card">
            <Field
              label="Title"
              inputProps={{ value: title, onChange: (event) => setTitle(event.target.value), maxLength: 160, required: true }}
            />
            <Field
              label="Question shown to the student"
              inputProps={{ value: question, onChange: (event) => setQuestion(event.target.value), maxLength: 500, required: true }}
            />
            <Field
              label="Tags"
              helpText="Press Enter or use a comma to add a tag."
              inputProps={{
                value: tagDraft,
                onChange: (event) => setTagDraft(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === "Enter" || event.key === ",") {
                    event.preventDefault();
                    addDraftTags();
                  }
                },
                onBlur: addDraftTags,
                maxLength: 32,
                placeholder: "Add a tag",
              }}
            />
            {tags.length > 0 && (
              <div className="exercise-editor-tags" aria-label="Selected tags">
                {tags.map((tag) => (
                  <span key={tag} className="exercise-editor-tag">
                    {tag}
                    <button
                      type="button"
                      aria-label={`Remove ${tag} tag`}
                      onClick={() => setTags((previous) => previous.filter((item) => item !== tag))}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <fieldset className="exercise-difficulty-picker">
              <legend>Difficulty</legend>
              <div className="exercise-difficulty-picker__options">
                {Array.from({ length: 5 }, (_, index) => {
                  const value = index + 1;
                  return (
                    <label
                      key={value}
                      className="exercise-difficulty-choice"
                    >
                      <input
                        type="radio"
                        name={`exercise-difficulty-${id}`}
                        value={value}
                        checked={difficulty === value}
                        onChange={() => setDifficulty(value)}
                        aria-label={`Difficulty ${value} of 5`}
                      />
                      <span className={`exercise-difficulty-dot ${difficulty >= value ? "is-filled" : ""}`} aria-hidden="true" />
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </Card>

          <Card className="exercise-editor-card">
            <div className="exercise-solution-heading">
              <h2>Solution</h2>
              <Button variant="secondary" size="40" onClick={() => setPreviewOpen(true)} disabled={!lines.some((line) => line.length > 0)}>
                Test it
              </Button>
            </div>
            <p className="exercise-help-text">
              Choose “Start here” beside a move to keep the earlier line, pause students before that move, then continue solving from there.
            </p>
            <div className="exercise-line-tabs" role="tablist" aria-label="Solution lines">
              {lines.map((line, index) => (
                <button
                  key={index}
                  type="button"
                  role="tab"
                  aria-selected={activeLineIndex === index}
                  onClick={() => {
                    setActiveLineIndex(index);
                    setCursor(line.length);
                  }}
                  className={activeLineIndex === index ? "is-active" : ""}
                >
                  Line {index + 1}{index === 0 ? " (main)" : ""}
                </button>
              ))}
              <Button type="button" variant="ghost" size="40" onClick={addLine}>
                + Add another correct line
              </Button>
            </div>
            {lines.map((line, index) => (
              <SolutionLine
                key={index}
                fen={startFen}
                line={line}
                active={activeLineIndex === index}
                startMoveIndex={startMoveIndex}
                onSelect={(moveIndex) => {
                  setActiveLineIndex(index);
                  setCursor(moveIndex + 1);
                }}
                onSetStartingMove={(moveIndex) => setStartingMove(index, moveIndex)}
                onDelete={() => deleteLine(index)}
                canDelete={lines.length > 1}
              />
            ))}
            <label className="exercise-checkmate-option">
              <input
                type="checkbox"
                checked={acceptAnyCheckmate}
                onChange={(event) => setAcceptAnyCheckmate(event.target.checked)}
              />
              <span>Also accept any move that gives checkmate</span>
            </label>
          </Card>

          <Card className="exercise-editor-card">
            <Field
              label="Hint (optional)"
              as="textarea"
              textareaProps={{ value: hint, onChange: (event) => setHint(event.target.value), maxLength: 1000, rows: 3 }}
            />
            <Field
              label="Explanation (shown after solving)"
              as="textarea"
              textareaProps={{ value: explanation, onChange: (event) => setExplanation(event.target.value), maxLength: 4000, rows: 4 }}
            />
          </Card>
        </div>
      </div>

      {saveError && <p className="exercise-save-error" role="alert">{saveError}</p>}
      <div className="exercise-editor-actions">
        <ButtonLink href="/exercises" variant="ghost">Cancel</ButtonLink>
        <Button disabled={saving} onClick={saveExercise}>
          {saving ? "Saving…" : "Save exercise"}
        </Button>
      </div>

      <Dialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title="Test exercise"
        className="exercise-preview-dialog"
      >
        <ExercisePreview
          key={`${startFen}-${JSON.stringify(lines)}-${startMoveIndex}-${previewOpen}`}
          fen={startFen}
          orientation={orientation}
          question={question}
          lines={lines.filter((line) => line.length > 0)}
          acceptAnyCheckmate={acceptAnyCheckmate}
          explanation={explanation}
          startMoveIndex={startMoveIndex}
        />
      </Dialog>
    </>
  );
}

function SolutionLine({
  fen,
  line,
  active,
  startMoveIndex,
  onSelect,
  onSetStartingMove,
  onDelete,
  canDelete,
}: {
  fen: string;
  line: string[];
  active: boolean;
  startMoveIndex: number | null;
  onSelect: (moveIndex: number) => void;
  onSetStartingMove: (moveIndex: number) => void;
  onDelete: () => void;
  canDelete: boolean;
}) {
  const formatted = formatMoves(fen, line);
  const startsWithBlack = new Chess(fen).turn() === "b";
  return (
    <div className={`exercise-solution-line ${active ? "is-active" : ""}`}>
      {line.length ? (
        <ol className="exercise-solution-moves" aria-label="Moves in this solution line">
          {formatted.map((move, index) => (
            <li key={`${move.uci}-${index}`}>
              {(startsWithBlack || index % 2 === 0) && (
                <span className="exercise-move-number">
                  {Math.floor(index / 2) + 1}
                  {(startsWithBlack ? index % 2 === 0 : index % 2 === 1)
                    ? "..."
                    : "."}
                </span>
              )}
              <button type="button" onClick={() => onSelect(index)} aria-label={`Select move ${move.san}`}>
                {move.san}
              </button>
              <button
                type="button"
                className={`exercise-move-start${startMoveIndex === index ? " is-selected" : ""}`}
                onClick={() => onSetStartingMove(index)}
                aria-label={`Make ${move.san} the starting move`}
                aria-pressed={startMoveIndex === index}
              >
                Start here
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <span className="exercise-empty-line">Play moves on the board to record this line.</span>
      )}
      {canDelete && (
        <button type="button" className="exercise-solution-line__delete" onClick={onDelete} aria-label="Delete this solution line">
          Delete line
        </button>
      )}
    </div>
  );
}

function ExercisePreview({
  fen,
  orientation,
  question,
  lines,
  acceptAnyCheckmate,
  explanation,
  startMoveIndex,
}: {
  fen: string;
  orientation: "white" | "black";
  question: string;
  lines: string[][];
  acceptAnyCheckmate: boolean;
  explanation: string;
  startMoveIndex: number | null;
}) {
  const initialMoves = startMoveIndex === null ? [] : lines[0]?.slice(0, startMoveIndex) ?? [];
  const [moves, setMoves] = useState<string[]>(initialMoves);
  const [feedback, setFeedback] = useState("");
  const [solved, setSolved] = useState(false);
  const currentFen = getExercisePosition(fen, moves) ?? fen;
  const boardId = `exercise-preview-tools-${useId().replace(/:/g, "")}`;

  function checkMove(from: Square, to: Square, promotion?: PieceSymbol): boolean {
    if (solved) return false;
    const uci = getUciMove(from, to, promotion);
    const game = new Chess(currentFen);
    try {
      const move = game.move({ from, to, ...(promotion ? { promotion } : {}) });
      if (!move) return false;
    } catch {
      return false;
    }
    const nextMoves = [...moves, uci];
    if (acceptAnyCheckmate && game.isCheckmate()) {
      setMoves(nextMoves);
      setSolved(true);
      setFeedback("Correct — checkmate.");
      return true;
    }

    const matchingLines = lines.filter(
      (line) =>
        line[moves.length] === uci &&
        moves.every((move, index) => line[index] === move),
    );
    if (matchingLines.length === 0) {
      setFeedback("Not quite, try again.");
      return false;
    }

    const reply = matchingLines[0][moves.length + 1];
    if (reply) nextMoves.push(reply);
    const lineSolved = matchingLines.some(
      (line) => line.length <= nextMoves.length && line.every((move, index) => nextMoves[index] === move),
    );
    setMoves(nextMoves);
    setSolved(lineSolved);
    setFeedback(lineSolved ? "Correct — solved." : reply ? `Correct. Reply: ${reply}` : "Correct.");
    return true;
  }

  return (
    <div className="exercise-preview">
      <p className="exercise-preview__question">{question}</p>
      <div className="exercise-preview__board">
        <ChessBoard fen={currentFen} orientation={orientation} symbolsHostId={boardId} viewOnly={false} onMove={checkMove} />
      </div>
      <p role="status" className="exercise-preview__feedback">{feedback || "Make a move to test this exercise."}</p>
      {solved && explanation && (
        <section className="exercise-preview__explanation">
          <h3>Why it works</h3>
          <p>{explanation}</p>
        </section>
      )}
      <div className="exercise-preview__actions">
        <Button
          variant="secondary"
          size="40"
          onClick={() => {
            setMoves(initialMoves);
            setFeedback("");
            setSolved(false);
          }}
        >
          Start again
        </Button>
        <span className="exercise-preview__note">Preview only — no attempt is saved.</span>
      </div>
    </div>
  );
}

function formatMoves(fen: string, moves: string[]): { uci: string; san: string }[] {
  const game = new Chess(fen);
  const formatted: { uci: string; san: string }[] = [];
  for (const uci of moves) {
    try {
      const move = game.move({
        from: uci.slice(0, 2) as Square,
        to: uci.slice(2, 4) as Square,
        ...(uci.length === 5 ? { promotion: uci[4] as PieceSymbol } : {}),
      });
      if (!move) break;
      formatted.push({ uci, san: move.san });
    } catch {
      break;
    }
  }
  return formatted;
}

function getCurrentTurn(fen: string): string {
  try {
    return new Chess(fen).turn();
  } catch {
    return "w";
  }
}