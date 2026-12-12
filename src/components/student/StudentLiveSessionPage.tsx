"use client";

import Link from "next/link";
import {
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { DrawShape } from "chessground/draw";
import type { Square } from "chess.js";
import ChessBoard from "@/src/components/board/ChessBoard";
import MoveList from "@/src/components/board/MoveList";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { ButtonLink } from "@/src/components/ui";
import { addStudentCommentAction } from "@/src/lib/data/comment-actions";
import type { StudentCommentMessage } from "@/src/components/student/StudentStudyViewer";
import {
  getMoveQualitySymbol,
  type MoveQualitySymbol,
} from "@/src/lib/chess/annotations";
import {
  getNextPath,
  getNodeForPath,
  getPreviousPath,
  parsePgn,
  type PgnPath,
} from "@/src/lib/chess/pgn";
import { createStudentLiveSessionChannel } from "@/src/lib/live/channel";
import {
  LIVE_SESSION_IDLE_MS,
  type LivePresence,
  type LiveStatePayload,
} from "@/src/lib/live/types";
import {
  validateLiveEndedMessage,
  validateLiveState,
  validateLiveStateMessage,
} from "@/src/lib/live/validate";
import {
  acceptLiveSnapshot,
  LIVE_STATE_RESYNC_MS,
  normalizeLiveSnapshotPath,
  shouldResyncLiveState,
} from "@/src/lib/live/state-sync";

interface LiveChapter {
  id: string;
  title: string;
  position: number;
  pgn: string;
  orientation: string;
}

type LiveComment = StudentCommentMessage;

const STARTING_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export default function StudentLiveSessionPage({
  studentId,
  studentName,
  coachId,
  coachName,
  studyId,
  studyTitle,
  sessionId,
  startedAt,
  updatedAt,
  initialChapterId,
  initialSharing,
  initialState,
  chapters,
  comments: initialComments,
}: {
  studentId: string;
  studentName: string;
  coachId: string;
  coachName: string;
  studyId: string;
  studyTitle: string;
  sessionId: string;
  startedAt: string;
  updatedAt: string;
  initialChapterId: string | null;
  initialSharing: boolean;
  initialState: LiveStatePayload | null;
  chapters: LiveChapter[];
  comments: LiveComment[];
}) {
  const chapterIds = useMemo(
    () => new Set(chapters.map((chapter) => chapter.id)),
    [chapters],
  );
  const chapterById = useMemo(
    () => new Map(chapters.map((chapter) => [chapter.id, chapter])),
    [chapters],
  );
  const parsedChapters = useMemo(
    () =>
      new Map(
        chapters.map((chapter) => [chapter.id, parsePgn(chapter.pgn)]),
      ),
    [chapters],
  );
  const safeInitialState = useMemo(() => {
    if (!initialState) return null;
    const parsed = parsedChapters.get(initialState.chapterId);
    const node = parsed?.ok && initialState.path
      ? getNodeForPath(parsed.tree, initialState.path)
      : null;
    const pathIsUsable = initialState.path === null || Boolean(
      node &&
      (initialState.tempLine.length > 0 || node.fen === initialState.fen),
    );
    return normalizeLiveSnapshotPath(initialState, pathIsUsable);
  }, [initialState, parsedChapters]);
  const [liveState, setLiveState] = useState<LiveStatePayload | null>(safeInitialState);
  const liveStateRef = useRef<LiveStatePayload | null>(safeInitialState);
  const sequenceRef = useRef(safeInitialState?.seq ?? -1);
  const lastStateSyncAtRef = useRef(0);
  const detachedRef = useRef(false);
  const lastActivityAtRef = useRef(updatedAt);
  const [sharing, setSharing] = useState(initialSharing);
  const [detached, setDetached] = useState(false);
  const [localChapterId, setLocalChapterId] = useState(
    safeInitialState?.chapterId ?? initialChapterId ?? chapters[0]?.id ?? "",
  );
  const [localPath, setLocalPath] = useState<PgnPath | null>(
    safeInitialState?.path ?? null,
  );
  const [presence, setPresence] = useState<LivePresence[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<
    "connecting" | "connected" | "reconnecting"
  >("connecting");
  const [ended, setEnded] = useState(false);
  const [startedMinutes, setStartedMinutes] = useState(0);
  const channelRef = useRef<
    ReturnType<typeof createStudentLiveSessionChannel> | null
  >(null);

  const channelCallbacks = useMemo(
    () => ({
      onStatus(status: string) {
        setConnectionStatus(status === "SUBSCRIBED" ? "connected" : "reconnecting");
      },
      onPresence(nextPresence: LivePresence[]) {
        setPresence(nextPresence);
      },
      onState(message: unknown) {
        const next = validateLiveStateMessage(message, coachId, chapterIds);
        if (!next) return;
        if (next.sharing === false) {
          if (next.seq !== undefined && next.seq < sequenceRef.current) return;
          if (next.seq !== undefined) sequenceRef.current = next.seq;
          setSharing(false);
          lastStateSyncAtRef.current = Date.now();
          return;
        }
        const parsed = parsedChapters.get(next.chapterId);
        const node = parsed?.ok && next.path
          ? getNodeForPath(parsed.tree, next.path)
          : null;
        const pathIsUsable = next.path === null || Boolean(
          node && (next.tempLine.length > 0 || node.fen === next.fen),
        );
        const accepted = acceptLiveSnapshot(
          next,
          sequenceRef.current,
          pathIsUsable,
        );
        if (!accepted) return;
        sequenceRef.current = accepted.seq;
        liveStateRef.current = accepted;
        setLiveState(accepted);
        setSharing(true);
        lastStateSyncAtRef.current = Date.now();
        if (!detachedRef.current) {
          setLocalChapterId(accepted.chapterId);
          setLocalPath(accepted.path);
        }
      },
      onEnded(message: unknown) {
        if (validateLiveEndedMessage(message, coachId)) setEnded(true);
      },
      onSessionUpdate(record: unknown) {
        if (!isRecord(record)) return;
        if (record.status === "ended") {
          setEnded(true);
          return;
        }
        if (typeof record.updated_at === "string") {
          lastActivityAtRef.current = record.updated_at;
          if (Date.now() - Date.parse(record.updated_at) >= LIVE_SESSION_IDLE_MS) {
            setEnded(true);
            return;
          }
        }
        if (record.sharing === false) setSharing(false);
        else if (record.sharing === true) setSharing(true);
        const snapshot = validateLiveState(record.state, chapterIds);
        if (snapshot?.sharing) {
          const parsed = parsedChapters.get(snapshot.chapterId);
          const node = parsed?.ok && snapshot.path
            ? getNodeForPath(parsed.tree, snapshot.path)
            : null;
          const pathIsUsable = snapshot.path === null || Boolean(
            node && (snapshot.tempLine.length > 0 || node.fen === snapshot.fen),
          );
          const accepted = acceptLiveSnapshot(
            snapshot,
            sequenceRef.current,
            pathIsUsable,
          );
          if (!accepted) return;
          lastStateSyncAtRef.current = Date.now();
          sequenceRef.current = accepted.seq;
          liveStateRef.current = accepted;
          setLiveState(accepted);
          if (!detachedRef.current) {
            setLocalChapterId(accepted.chapterId);
            setLocalPath(accepted.path);
          }
        }
      },
    }),
    [chapterIds, coachId, parsedChapters],
  );

  useEffect(() => {
    let active = true;
    if (safeInitialState) lastStateSyncAtRef.current = Date.now();
    const channel = createStudentLiveSessionChannel(
      sessionId,
      studentId,
      studentName,
      {
        onStatus(status, error) {
          if (!active) return;
          channelCallbacks.onStatus(status);
          if (error) console.error("Live session connection failed.");
        },
        onPresence(nextPresence) {
          if (active) channelCallbacks.onPresence(nextPresence);
        },
        onState(message) {
          if (active) channelCallbacks.onState(message);
        },
        onEnded(message) {
          if (active) channelCallbacks.onEnded(message);
        },
        onSessionUpdate(record) {
          if (active) channelCallbacks.onSessionUpdate(record);
        },
      },
    );
    channelRef.current = channel;
    void channel.subscribe().catch(() => {
      if (active) setConnectionStatus("reconnecting");
    });
    const requestStateIfStale = () => {
      if (
        !active ||
        document.hidden ||
        detachedRef.current ||
        !shouldResyncLiveState(lastStateSyncAtRef.current, Date.now())
      ) {
        return;
      }
      void channel.requestState().then((status) => {
        if (active && status !== "ok") setConnectionStatus("reconnecting");
      }).catch(() => {
        if (active) setConnectionStatus("reconnecting");
      });
    };
    const resyncTimer = window.setInterval(
      requestStateIfStale,
      LIVE_STATE_RESYNC_MS,
    );
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        lastStateSyncAtRef.current = 0;
        requestStateIfStale();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      active = false;
      window.clearInterval(resyncTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      channelRef.current = null;
      void channel.close();
    };
  }, [channelCallbacks, safeInitialState, sessionId, studentId, studentName]);

  useEffect(() => {
    const expiry = window.setInterval(() => {
      if (
        Date.now() - Date.parse(lastActivityAtRef.current) >= LIVE_SESSION_IDLE_MS
      ) {
        setEnded(true);
      }
    }, 60_000);
    return () => window.clearInterval(expiry);
  }, [updatedAt]);

  useEffect(() => {
    const updateStarted = () =>
      setStartedMinutes(Math.max(0, Math.floor((Date.now() - Date.parse(startedAt)) / 60_000)));
    updateStarted();
    const timer = window.setInterval(updateStarted, 60_000);
    return () => window.clearInterval(timer);
  }, [startedAt]);

  const currentChapterId = detached
    ? localChapterId
    : liveState?.chapterId ?? initialChapterId ?? chapters[0]?.id ?? "";
  const currentChapter = chapterById.get(currentChapterId) ?? chapters[0];
  const parsed = currentChapter ? parsedChapters.get(currentChapter.id) : null;
  const tree = parsed?.ok ? parsed.tree : null;
  const currentPath = detached ? localPath : liveState?.path ?? null;
  const currentNode = tree && currentPath ? getNodeForPath(tree, currentPath) : null;
  const followingState = !detached && liveState?.chapterId === currentChapter?.id;
  const boardFen = followingState
    ? liveState.fen
    : currentNode?.fen ?? tree?.initialFen ?? STARTING_FEN;
  const orientation = followingState
    ? liveState.orientation
    : currentChapter?.orientation === "black"
      ? "black"
      : "white";
  const lastMove = followingState
    ? liveState.lastMove
    : currentNode
      ? [currentNode.from, currentNode.to] as [string, string]
      : null;
  const visibleShapes: DrawShape[] = followingState
    ? liveState.shapes.map((shape) => ({
        orig: shape.orig as DrawShape["orig"],
        ...(shape.dest ? { dest: shape.dest as DrawShape["dest"] } : {}),
        brush: shape.brush,
      }))
    : currentNode
      ? [
          ...currentNode.arrows.map((arrow) => ({
            orig: arrow.from,
            dest: arrow.to,
            brush: arrow.color,
          })),
          ...currentNode.highlights.map((highlight) => ({
            orig: highlight.square,
            brush: highlight.color,
          })),
        ]
      : [];
  const moveSymbol = followingState
    ? liveState.badge?.symbol ?? null
    : getMoveQualitySymbol(currentNode?.nags);
  const movePosition = (() => {
    if (!currentNode) return null;
    if (followingState && liveState?.tempLine.length && currentNode.fen !== liveState.fen) {
      return null;
    }
    return {
      ply: currentNode.ply,
      san: currentNode.san,
      fen: currentNode.fen,
    };
  })();
  const coachOnline = presence.some((item) => item.role === "coach");
  const coachChapter = liveState ? chapterById.get(liveState.chapterId) : null;
  const coachTreeResult = coachChapter
    ? parsedChapters.get(coachChapter.id)
    : null;
  const coachTree = coachTreeResult?.ok ? coachTreeResult.tree : null;
  const coachMoveNumber = liveState?.path && coachTree
    ? Math.ceil((getNodeForPath(coachTree, liveState.path)?.ply ?? 0) / 2)
    : 0;
  const tempLine = followingState ? liveState.tempLine : [];
  const previousLocalPath = tree && localPath
    ? getPreviousPath(tree, localPath)
    : null;
  const nextLocalPath = tree
    ? localPath
      ? getNextPath(tree, localPath)
      : tree.moves.length > 0
        ? [0]
        : null
    : null;

  const setLookingAround = useCallback(
    async (nextDetached: boolean, selectedPath?: PgnPath | null) => {
      if (nextDetached) {
        const latest = liveStateRef.current;
        setLocalChapterId(latest?.chapterId ?? currentChapterId);
        setLocalPath(selectedPath === undefined ? latest?.path ?? null : selectedPath);
        detachedRef.current = true;
        setDetached(true);
        try {
          await channelRef.current?.setDetached(true);
        } catch {
          setConnectionStatus("reconnecting");
        }
        return;
      }

      const latest = liveStateRef.current;
      detachedRef.current = false;
      setDetached(false);
      setLocalChapterId(latest?.chapterId ?? currentChapterId);
      setLocalPath(latest?.path ?? null);
      try {
        await channelRef.current?.setDetached(false);
        await channelRef.current?.requestState();
      } catch {
        setConnectionStatus("reconnecting");
      }
    },
    [currentChapterId],
  );

  const onSelectMove = useCallback(
    (path: PgnPath) => {
      if (!detached) void setLookingAround(true, path);
      else setLocalPath(path);
    },
    [detached, setLookingAround],
  );

  const selectLocalChapter = (chapterId: string) => {
    if (!detached) return;
    setLocalChapterId(chapterId);
    setLocalPath(null);
  };

  if (ended) {
    return (
      <main className="student-live-ended">
        <p className="student-live-ended__eyebrow">Live session</p>
        <h1>Session ended</h1>
        <p>This live session with {coachName} has ended.</p>
        <ButtonLink href={`/my-studies/${studyId}/chapters`}>
          Open study chapters
        </ButtonLink>
        <Link href="/my-studies" className="student-live-ended__back">
          Back to My studies
        </Link>
      </main>
    );
  }

  return (
    <main className="student-live-page">
      <header className="student-live-page__header">
        <Breadcrumbs
          items={[
            { label: "My studies", href: "/my-studies" },
            { label: studyTitle, href: `/my-studies/${studyId}/chapters` },
            { label: "Live session" },
          ]}
        />
        <div className="student-live-page__title-row">
          <div>
            <p className="student-live-page__eyebrow">LIVE SESSION</p>
            <h1>Live session with {coachName}</h1>
          </div>
          <span className="student-live-live-pill"><span aria-hidden="true" /> LIVE</span>
        </div>
      </header>

      <div className="student-live-content">
        <aside className="student-live-sidebar">
          <section className="student-live-status-card" aria-label="Session status">
            <p className="student-live-section-label">SESSION STATUS</p>
            <p className="student-live-status-line">
              <span
                className={`student-live-status-dot${coachOnline ? " is-online" : ""}`}
              />
              {coachOnline ? "Coach online" : "Coach disconnected, waiting..."}
            </p>
            <p className="student-live-status-line">
              <span className="student-live-status-dot is-online" /> You connected
            </p>
            <p className="student-live-status-caption">
              Started {startedMinutes < 1 ? "just now" : `${startedMinutes} min ago`}
            </p>
            <p className="student-live-connection" role="status">
              {connectionStatus === "reconnecting"
                ? "Reconnecting..."
                : connectionStatus === "connecting"
                  ? "Connecting..."
                  : "Connected"}
            </p>
          </section>

          <nav className="student-live-chapters" aria-label="Study chapters">
            <p className="student-live-section-label">CHAPTERS</p>
            {chapters.map((chapter, index) => (
              <button
                key={chapter.id}
                type="button"
                className={`student-live-chapter${chapter.id === currentChapter?.id ? " is-active" : ""}`}
                aria-current={chapter.id === currentChapter?.id ? "page" : undefined}
                disabled={!detached}
                onClick={() => selectLocalChapter(chapter.id)}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <span>{chapter.title}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="student-live-board-area" aria-label="Coach board">
          <div className="student-live-board-toolbar">
            <label className="student-live-chapter-select-label">
              <span className="sr-only">Select chapter</span>
              <select
                aria-label="Select chapter"
                value={currentChapter?.id ?? ""}
                disabled={!detached}
                onChange={(event) => selectLocalChapter(event.currentTarget.value)}
              >
                {chapters.map((chapter, index) => (
                  <option key={chapter.id} value={chapter.id}>
                    {String(index + 1).padStart(2, "0")} · {chapter.title}
                  </option>
                ))}
              </select>
            </label>
            <span className="student-live-follow-chip">
              {detached
                ? `Coach is on move ${coachMoveNumber}`
                : "Following your coach"}
            </span>
            <button
              type="button"
              className="student-live-detach-button"
              onClick={() => void setLookingAround(!detached)}
            >
              {detached ? "Back to coach" : "Look around by yourself"}
            </button>
          </div>
          <div className="student-live-board-wrap">
            <div className="student-live-board-stage">
              <ChessBoard
                fen={boardFen}
                orientation={orientation}
                lastMove={lastMove as [Square, Square] | null}
                annotationSquare={
                  moveSymbol
                    ? ((followingState
                        ? liveState.badge?.square
                        : currentNode?.to) as Square | undefined) ?? null
                    : null
                }
                moveAnnotation={isMoveQualitySymbol(moveSymbol) ? moveSymbol : null}
                shapes={visibleShapes}
                drawing="temporary"
                positionKey={`${currentChapter?.id ?? ""}:${currentPath?.join(".") ?? "start"}:${followingState ? liveState?.fen : boardFen}`}
                symbolsHostId="student-live-board-symbols"
                viewOnly
                showSymbols={false}
              />
            </div>
            {!sharing && (
              <div className="student-live-paused-overlay" role="status">
                <p>Your coach paused sharing</p>
                <span>The last position is still shown.</span>
              </div>
            )}
          </div>
          <div id="student-live-board-symbols" className="student-live-symbol-host" />
          {tempLine.length > 0 && (
            <div className="student-live-temp-line" aria-label="Coach's temporary line">
              <span>Coach&apos;s free line</span>
              {tempLine.map((san, index) => (
                <span key={`${index}-${san}`}>{san}</span>
              ))}
            </div>
          )}
        </section>

        <aside className="student-live-right-panel">
          <section className="student-live-moves">
            <div className="student-live-panel-heading">
              <h2>{currentChapter?.title ?? "Chapter"}</h2>
              {!detached && <span>Coach&apos;s move</span>}
            </div>
            {tree ? (
              <MoveList
                tree={tree}
                currentPath={currentPath}
                onSelect={onSelectMove}
              />
            ) : (
              <p className="student-live-empty">This chapter has no readable moves.</p>
            )}
            {detached && tree && (
              <div className="student-live-local-navigation">
                <button
                  type="button"
                  disabled={!previousLocalPath}
                  onClick={() => setLocalPath(previousLocalPath)}
                >
                  Previous move
                </button>
                <button
                  type="button"
                  disabled={!nextLocalPath}
                  onClick={() => setLocalPath(nextLocalPath)}
                >
                  Next move
                </button>
              </div>
            )}
          </section>

          <LiveCoachComments
            key={`${currentChapter?.id ?? ""}:${movePosition?.ply ?? "start"}:${movePosition?.san ?? ""}`}
            chapterId={currentChapter?.id ?? ""}
            studentId={studentId}
            comments={initialComments.filter(
              (comment) => comment.chapterId === currentChapter?.id,
            )}
            position={movePosition}
          />
        </aside>
      </div>
    </main>
  );
}

function LiveCoachComments({
  chapterId,
  studentId,
  comments,
  position,
}: {
  chapterId: string;
  studentId: string;
  comments: LiveComment[];
  position: { ply: number; san: string; fen: string } | null;
}) {
  const [actionState, formAction, pending] = useActionForPosition(
    chapterId,
    position,
  );
  const matchingRoots = position
    ? comments.filter(
        (comment) =>
          comment.parentId === null &&
          comment.authorId === studentId &&
          comment.ply === position.ply &&
          comment.san === position.san &&
          comment.fen === position.fen,
      )
    : [];

  return (
    <div className="student-live-comment-panel">
      <section>
        <p className="student-live-section-label">COACH COMMENT</p>
        {matchingRoots.length === 0 ? (
          <p className="student-live-empty">No comment on this move yet.</p>
        ) : (
          matchingRoots.map((root) => (
            <article key={root.id} className="student-live-comment-thread">
              <p>{root.body}</p>
              {comments
                .filter((comment) => comment.parentId === root.id)
                .map((reply) => (
                  <div key={reply.id} className="student-live-coach-reply">
                    <span>Coach reply</span>
                    <p>{reply.body}</p>
                  </div>
                ))}
            </article>
          ))
        )}
      </section>
      <section>
        <p className="student-live-section-label">ASK YOUR COACH</p>
        {position && chapterId ? (
          <form action={formAction} className="student-live-ask-form">
            <label htmlFor="student-live-question">Ask about {position.san}</label>
            <textarea
              id="student-live-question"
              name="body"
              maxLength={2000}
              required
              rows={3}
              placeholder="Write your question..."
            />
            <button type="submit" disabled={pending}>
              {pending ? "Sending..." : "Send"}
            </button>
            {actionState?.error && <p role="alert">{actionState.error}</p>}
            {actionState?.sent && <p role="status">Question sent to your coach.</p>}
          </form>
        ) : (
          <p className="student-live-empty">
            Select a study move to ask your coach about it.
          </p>
        )}
      </section>
    </div>
  );
}

function useActionForPosition(
  chapterId: string,
  position: { ply: number; san: string; fen: string } | null,
) {
  const action = position
    ? addStudentCommentAction.bind(null, chapterId, position, null)
    : async (
        _previousState: Awaited<ReturnType<typeof addStudentCommentAction>>,
        _formData: FormData,
      ) => {
        void _previousState;
        void _formData;
        return null;
      };
  return useActionState(action, null);
}

function isMoveQualitySymbol(
  value: string | null,
): value is MoveQualitySymbol {
  return value !== null && ["!", "?", "!!", "??", "!?", "?!"].includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}