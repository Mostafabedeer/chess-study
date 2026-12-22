"use client";

import { Chess } from "chess.js";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { Square } from "chess.js";
import { useRouter } from "next/navigation";
import BoardStage from "@/src/components/board/BoardStage";
import ChessBoard from "@/src/components/board/ChessBoard";
import type { BoardShape } from "@/src/lib/board/board";
import Button, { ButtonLink } from "@/src/components/ui/Button";
import HomeworkExerciseCommentPanel from "@/src/components/student/homework/HomeworkExerciseCommentPanel";
import {
  giveUpStudentExerciseAction,
  recordStudentHomeworkVisibleTimeAction,
  requestStudentExerciseHintAction,
  submitStudentExerciseMoveAction,
} from "@/src/lib/data/homework-student-actions";
import type { StudentHomeworkItemData } from "@/src/lib/data/homework-student";
import { applyHomeworkUciMove, replayHomeworkUciLine } from "@/src/lib/chess/homework";

export default function ExerciseRunner({
  homework,
  item,
  nextHref,
  exerciseNumber,
  exerciseTotal,
  progressItems,
}: {
  homework: { id: string; title: string; instructions: string };
  item: StudentHomeworkItemData;
  nextHref: string | null;
  exerciseNumber: number;
  exerciseTotal: number;
  progressItems: { id: string; complete: boolean }[];
}) {
  const router = useRouter();
  const originalFen = item.fen ?? "";
  const startMovesKey = (item.startMoves ?? []).join("|");
  const startMoves = useMemo(
    () => startMovesKey ? startMovesKey.split("|") : [],
    [startMovesKey],
  );
  const previewLine = useMemo(
    () => replayHomeworkUciLine(originalFen, startMoves),
    [originalFen, startMoves],
  );
  const startingFen = previewLine?.fen ?? originalFen;
  const acceptedMovesKey = readUciMoves(item.attempt?.accepted_moves).join("|");
  const acceptedMovesAtLoad = useMemo(
    () => acceptedMovesKey ? acceptedMovesKey.split("|") : [],
    [acceptedMovesKey],
  );
  const replayed = useMemo(
    () => replayHomeworkUciLine(startingFen, acceptedMovesAtLoad),
    [startingFen, acceptedMovesAtLoad],
  );
  const startedGivenUp = item.attempt?.status === "gave_up";
  const initialFen = startedGivenUp ? startingFen : replayed?.fen ?? startingFen;
  const initialLastMove = startedGivenUp
    ? previewLine?.lastMove ?? null
    : replayed?.lastMove ?? previewLine?.lastMove ?? null;
  const showingPreviewInitially = startMoves.length > 0 && Boolean(previewLine);
  const initialBoardFen = showingPreviewInitially ? originalFen : initialFen;
  const initialBoardMove = showingPreviewInitially ? null : initialLastMove;
  const initialPositionRef = useRef({ fen: initialFen, lastMove: initialLastMove });
  const [fen, setFen] = useState(initialBoardFen);
  const [lastMove, setLastMove] = useState<[Square, Square] | null>(initialBoardMove);
  const [showingStartMoves, setShowingStartMoves] = useState(showingPreviewInitially);
  const [startPreviewError, setStartPreviewError] = useState(
    startMoves.length > 0 && !previewLine
      ? "The selected starting moves could not be replayed. Please refresh."
      : "",
  );
  const [wrongSquares, setWrongSquares] = useState<[Square, Square] | null>(null);
  const [wrongMoves, setWrongMoves] = useState(item.attempt?.wrong_moves ?? 0);
  const [hintsUsed, setHintsUsed] = useState(item.attempt?.hints_used ?? 0);
  const [hint, setHint] = useState(item.hint ?? null);
  const [explanation, setExplanation] = useState(item.explanation ?? null);
  const [solutionLines, setSolutionLines] = useState(item.solutionLines ?? []);
  const [solved, setSolved] = useState(item.attempt?.status === "solved");
  const [gaveUp, setGaveUp] = useState(startedGivenUp);
  const [complete, setComplete] = useState(
    item.attempt?.status === "solved" || startedGivenUp,
  );
  const [homeworkComplete, setHomeworkComplete] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(startedGivenUp);
  const [revealingSolution, setRevealingSolution] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [activeSeconds, setActiveSeconds] = useState(item.attempt?.time_spent_seconds ?? 0);
  const fenRef = useRef(initialBoardFen);
  const lastMoveRef = useRef<[Square, Square] | null>(initialBoardMove);
  const acceptedMovesRef = useRef(acceptedMovesAtLoad);
  const completeRef = useRef(item.attempt?.status === "solved" || startedGivenUp);
  const pendingRef = useRef(false);
  const solutionTimer = useRef<number | null>(null);
  const startMovesTimer = useRef<number | null>(null);
  const wrongFlashTimer = useRef<number | null>(null);
  const symbolsHostId = `homework-symbols-${useId().replaceAll(":", "")}`;

  const setBoardPosition = useCallback((nextFen: string, move: [Square, Square] | null) => {
    fenRef.current = nextFen;
    lastMoveRef.current = move;
    setFen(nextFen);
    setLastMove(move);
  }, [setFen, setLastMove]);

  const playSolution = useCallback((line: string[]) => {
    if (solutionTimer.current !== null) window.clearTimeout(solutionTimer.current);
    setBoardPosition(startingFen, null);
    setRevealingSolution(true);
    let index = 0;
    let position = startingFen;
    const showNextMove = () => {
      if (index >= line.length) {
        setRevealingSolution(false);
        return;
      }
      const applied = applyHomeworkUciMove(position, line[index]);
      if (!applied) {
        setError("The saved solution could not be replayed.");
        setRevealingSolution(false);
        return;
      }
      position = applied.fen;
      setBoardPosition(applied.fen, applied.lastMove);
      index += 1;
      solutionTimer.current = window.setTimeout(showNextMove, 480);
    };
    showNextMove();
  }, [setBoardPosition, startingFen]);

  useEffect(() => {
    if (startMoves.length === 0 || !previewLine) return;
    let index = 0;
    let position = originalFen;
    const showNextMove = () => {
      if (index >= startMoves.length) {
        const initialPosition = initialPositionRef.current;
        setBoardPosition(initialPosition.fen, initialPosition.lastMove);
        setShowingStartMoves(false);
        return;
      }
      const applied = applyHomeworkUciMove(position, startMoves[index]);
      if (!applied) {
        setStartPreviewError("The selected starting moves could not be replayed. Please refresh.");
        setShowingStartMoves(false);
        return;
      }
      position = applied.fen;
      setBoardPosition(applied.fen, applied.lastMove);
      index += 1;
      startMovesTimer.current = window.setTimeout(showNextMove, 480);
    };
    showNextMove();
    return () => {
      if (startMovesTimer.current !== null) window.clearTimeout(startMovesTimer.current);
    };
  }, [originalFen, previewLine, setBoardPosition, startMoves]);

  useEffect(() => {
    if (!startedGivenUp || showingStartMoves || !solutionLines[0]?.length) return;
    const timer = window.setTimeout(() => playSolution(solutionLines[0]), 0);
    return () => {
      window.clearTimeout(timer);
      if (solutionTimer.current !== null) window.clearTimeout(solutionTimer.current);
      if (wrongFlashTimer.current !== null) window.clearTimeout(wrongFlashTimer.current);
    };
  }, [playSolution, showingStartMoves, solutionLines, startedGivenUp]);

  useEffect(() => {
    if (complete) return;
    let lastTick = performance.now();
    let accruedMilliseconds = 0;
    let savedSeconds = 0;
    let queuedSeconds = 0;
    let sending = false;

    const sendQueuedTime = () => {
      if (sending || queuedSeconds <= 0) return;
      const seconds = Math.min(60, queuedSeconds);
      queuedSeconds -= seconds;
      sending = true;
      void recordStudentHomeworkVisibleTimeAction(homework.id, item.id, seconds).then((result) => {
        if (result.error) setError(result.error);
      }).finally(() => {
        sending = false;
        sendQueuedTime();
      });
    };

    const collectVisibleTime = (force = false) => {
      const now = performance.now();
      if (force || !document.hidden) accruedMilliseconds += now - lastTick;
      lastTick = now;
      const totalSeconds = Math.floor(accruedMilliseconds / 1000);
      setActiveSeconds((item.attempt?.time_spent_seconds ?? 0) + totalSeconds);
      const newSeconds = totalSeconds - savedSeconds;
      if (newSeconds > 0) {
        savedSeconds = totalSeconds;
        queuedSeconds += newSeconds;
        if (queuedSeconds >= 10 || force) sendQueuedTime();
      }
    };

    void recordStudentHomeworkVisibleTimeAction(homework.id, item.id, 0).then((result) => {
      if (result.error) setError(result.error);
    });
    const interval = window.setInterval(() => collectVisibleTime(), 1000);
    const onVisibilityChange = () => {
      collectVisibleTime(document.hidden);
    };
    const onPageHide = () => {
      collectVisibleTime(true);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      collectVisibleTime(true);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
      sendQueuedTime();
    };
  }, [complete, homework.id, item.attempt?.time_spent_seconds, item.id]);

  useEffect(() => {
    if (!homeworkComplete) return;
    const timeout = window.setTimeout(() => router.replace(`/homework/${homework.id}/results`), 4000);
    return () => window.clearTimeout(timeout);
  }, [homework.id, homeworkComplete, router]);

  useEffect(() => {
    if (!autoAdvance || revealingSolution || homeworkComplete) return;
    const timeout = window.setTimeout(() => {
      router.replace(nextHref ?? `/homework/${homework.id}/results`);
    }, 1800);
    return () => window.clearTimeout(timeout);
  }, [autoAdvance, homework.id, homeworkComplete, nextHref, revealingSolution, router]);

  async function submitMove(
    from: Square,
    to: Square,
    promotion: string | undefined,
    previousFen: string,
    previousLastMove: [Square, Square] | null,
    playerMove: NonNullable<ReturnType<typeof applyHomeworkUciMove>>,
  ) {
    const uci = `${from}${to}${promotion ?? ""}`;
    pendingRef.current = true;
    setPending(true);
    setError("");
    setFeedback("");
    setWrongSquares(null);
    try {
      const result = await submitStudentExerciseMoveAction(homework.id, item.id, uci);
      if (result.error) {
        setBoardPosition(previousFen, previousLastMove);
        setError(result.error);
        return;
      }
      if (result.alreadyFinished) {
        setBoardPosition(previousFen, previousLastMove);
        completeRef.current = true;
        setComplete(true);
        setSolved(true);
        setExplanation(result.explanation ?? null);
        setHomeworkComplete(result.homeworkComplete === true);
        setFeedback("Correct — this exercise is already complete.");
        return;
      }
      if (!result.correct) {
        setBoardPosition(previousFen, previousLastMove);
        const attemptNumber = result.wrongMoves ?? wrongMoves + 1;
        setWrongMoves(attemptNumber);
        setWrongSquares([from, to]);
        if (wrongFlashTimer.current !== null) window.clearTimeout(wrongFlashTimer.current);
        wrongFlashTimer.current = window.setTimeout(() => setWrongSquares(null), 1400);
        setFeedback("Not quite. Try again.");
        return;
      }

      setBoardPosition(playerMove.fen, playerMove.lastMove);
      const updatedMoves = [...acceptedMovesRef.current, uci];
      acceptedMovesRef.current = updatedMoves;
      setFeedback("Good move.");

      if (result.automaticReply) {
        await new Promise((resolve) => window.setTimeout(resolve, 320));
        const reply = applyHomeworkUciMove(fenRef.current, result.automaticReply);
        if (!reply) {
          setError("The automatic reply could not be replayed. Refresh to restore the board.");
          return;
        }
        setBoardPosition(reply.fen, reply.lastMove);
        const movesWithReply = [...acceptedMovesRef.current, result.automaticReply];
        acceptedMovesRef.current = movesWithReply;
      }

      if (result.solved) {
        completeRef.current = true;
        setComplete(true);
        setSolved(true);
        setExplanation(result.explanation ?? null);
        const tries = (result.wrongMoves ?? wrongMoves) + 1;
        setFeedback(`Correct! Solved on attempt ${tries} · ${hintsUsed} ${hintsUsed === 1 ? "hint" : "hints"}.`);
        setHomeworkComplete(result.homeworkComplete === true);
      }
    } catch {
      setBoardPosition(previousFen, previousLastMove);
      setError("Could not check that move. Please try again.");
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  function onBoardMove(from: Square, to: Square, promotion?: string) {
    if (
      pendingRef.current ||
      completeRef.current ||
      revealingSolution ||
      showingStartMoves ||
      startPreviewError
    ) return false;
    const previousFen = fenRef.current;
    const previousLastMove = lastMoveRef.current;
    const playerMove = applyHomeworkUciMove(
      previousFen,
      `${from}${to}${promotion ?? ""}`,
    );
    if (!playerMove) return false;
    setBoardPosition(playerMove.fen, playerMove.lastMove);
    void submitMove(from, to, promotion, previousFen, previousLastMove, playerMove);
    return true;
  }

  async function requestHint() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError("");
    try {
      const result = await requestStudentExerciseHintAction(homework.id, item.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setHint(result.hint ?? null);
      setHintsUsed(result.hintsUsed ?? hintsUsed + 1);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  async function giveUp() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError("");
    try {
      const result = await giveUpStudentExerciseAction(homework.id, item.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      const lines = result.solutionLines ?? [];
      setSolutionLines(lines);
      setExplanation(result.explanation ?? null);
      completeRef.current = true;
      setComplete(true);
      setGaveUp(true);
      setFeedback("Solution revealed. Moving to the next item.");
      setHomeworkComplete(result.homeworkComplete === true);
      setAutoAdvance(true);
      if (lines[0]?.length) playSolution(lines[0]);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  let orientation: "white" | "black" = "white";
  try {
    orientation = new Chess(startingFen).turn() === "w" ? "white" : "black";
  } catch {
    orientation = "white";
  }
  const shapes: BoardShape[] = wrongSquares
    ? wrongSquares.map((square) => ({ orig: square, brush: "red", by: "student" }))
    : [];
  const currentProgress = progressItems.findIndex((progressItem) => progressItem.id === item.id);
  const tries = wrongMoves + (solved ? 1 : 0);

  return (
    <main className="student-homework-runner">
      <section className="homework-runner__board-column" aria-label="Exercise board">
        <nav className="homework-runner__breadcrumbs" aria-label="Breadcrumb">
          <ButtonLink href="/homework" variant="ghost" size="44">Homework</ButtonLink>
          <span aria-hidden="true">›</span>
          <span>{homework.title}</span>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Exercise {exerciseNumber} of {exerciseTotal}</span>
        </nav>
        <div className="homework-runner__board-shell">
          <BoardStage>
            <ChessBoard
              fen={fen}
              orientation={orientation}
              lastMove={wrongSquares ? null : lastMove}
              shapes={shapes}
              symbolsHostId={symbolsHostId}
              showCoordinates
              showSymbols={false}
              drawing="off"
              viewOnly={pending || complete || revealingSolution || showingStartMoves || Boolean(startPreviewError)}
              onMove={onBoardMove}
            />
          </BoardStage>
        </div>
        <div id={symbolsHostId} className="chess-board-symbol-host" aria-hidden="true" />
        <p className="homework-runner__turn" aria-live="polite">
          {revealingSolution
            ? "Showing solution…"
            : showingStartMoves
              ? "Showing moves before the starting position…"
              : startPreviewError || item.question || `${orientation === "white" ? "White" : "Black"} to move`}
        </p>
      </section>

      <aside className="homework-runner__panel">
        <div className="homework-runner__panel-header">
          <ButtonLink href="/homework" variant="ghost" size="40">← Homework</ButtonLink>
          <span>{exerciseNumber} of {exerciseTotal}</span>
        </div>
        <div className="homework-runner__progress-dots" aria-label={`Exercise ${exerciseNumber} of ${exerciseTotal}`}>
          {progressItems.map((progressItem, index) => (
            <span
              key={progressItem.id}
              className={`homework-runner__progress-dot${progressItem.complete ? " is-complete" : ""}${index === currentProgress ? " is-current" : ""}`}
              aria-hidden="true"
            />
          ))}
        </div>
        <h1 className="homework-runner__title">{item.title}</h1>
        {homework.instructions && <p className="homework-runner__instructions">{homework.instructions}</p>}

        <div className="homework-runner__stats" aria-label="Exercise progress">
          <span>Attempts <strong>{tries}</strong></span>
          <span>Hints <strong>{hintsUsed}</strong></span>
          <span>Time <strong>{formatDuration(activeSeconds)}</strong></span>
        </div>

        <div className={`homework-runner__feedback${feedback.startsWith("Not quite") ? " homework-runner__feedback--wrong" : complete && solved ? " homework-runner__feedback--correct" : ""}`} aria-live="polite">
          {feedback || (complete ? gaveUp ? "Solution revealed." : `Correct! Solved on attempt ${tries} · ${hintsUsed} ${hintsUsed === 1 ? "hint" : "hints"}.` : "Find the best move for your side.")}
          {feedback.startsWith("Not quite") && <span>Attempt {wrongMoves}</span>}
        </div>
        {explanation && complete && (
          <div className="homework-runner__explanation">
            <h2>Why this works</h2>
            <p>{explanation}</p>
          </div>
        )}
        {hint && (
          <div className="homework-runner__hint" role="status">
            <strong>Hint</strong>
            <p>{hint}</p>
          </div>
        )}

        {error && <p className="homework-runner__error" role="alert">{error}</p>}
        {startPreviewError && <p className="homework-runner__error" role="alert">{startPreviewError}</p>}

        {!complete ? (
          <div className="homework-runner__actions">
            <Button
              type="button"
              variant="secondary"
              disabled={pending || showingStartMoves || Boolean(startPreviewError)}
              onClick={requestHint}
            >
              {pending ? "Checking…" : "Hint"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={pending || showingStartMoves || Boolean(startPreviewError) || wrongMoves < 3}
              onClick={giveUp}
            >
              Show solution (after 3 tries)
            </Button>
          </div>
        ) : (
          <div className="homework-runner__actions">
            {nextHref ? (
              <ButtonLink href={nextHref} size="44">Next item</ButtonLink>
            ) : (
              <ButtonLink href={`/homework/${homework.id}/results`} size="44">View results</ButtonLink>
            )}
            {homeworkComplete && <span className="homework-runner__redirect-note" role="status">Homework complete. Opening your results…</span>}
          </div>
        )}

        {complete && item.commentContext && (
          <section className="homework-runner__comment">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowCommentBox((shown) => !shown)}
              aria-expanded={showCommentBox}
            >
              {showCommentBox ? "Close coach comment" : "Ask your coach about this"}
            </Button>
            {showCommentBox && (
              <HomeworkExerciseCommentPanel
                chapterId={item.commentContext.chapterId}
                studentId={item.commentContext.studentId}
                comments={item.commentContext.comments}
                position={item.commentContext.position}
              />
            )}
          </section>
        )}
        {complete && !item.commentContext && (
          <p className="homework-runner__comment-note">
            This exercise has no linked shared-study position for a comment thread.
          </p>
        )}
        <p className="homework-runner__time-note">Visible time is saved while this exercise is open.</p>
      </aside>
    </main>
  );
}

function readUciMoves(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((move): move is string =>
    typeof move === "string" && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move),
  );
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}