"use client";

import Link from "next/link";
import {
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { BoardShape } from "@/src/lib/board/board";
import { Chess, type PieceSymbol, type Square } from "chess.js";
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
  mergeLiveShapesByOwner,
  reconcilePendingLiveActions,
  sameLiveShape,
  validateLiveControlNoticeMessage,
  validateLiveRejectedMessage,
} from "@/src/lib/live/student-control";
import {
  LIVE_SESSION_IDLE_MS,
  type LiveActionPayload,
  type LiveActionRequest,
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
  const authoritativeStateRef = useRef<LiveStatePayload | null>(safeInitialState);
  const pendingActionsRef = useRef(new Map<string, LiveStatePayload>());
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
  const [controlNow, setControlNow] = useState(0);
  const subscribeCooldown = useCallback(
    (notify: () => void) => subscribeToControlRequestCooldown(sessionId, notify),
    [sessionId],
  );
  const getCooldownSnapshot = useCallback(
    () => getControlRequestCooldown(sessionId),
    [sessionId],
  );
  const requestCooldownUntil = useSyncExternalStore(
    subscribeCooldown,
    getCooldownSnapshot,
    getServerControlRequestCooldown,
  );
  const requestSent = requestCooldownUntil > controlNow;
  const [actionFeedback, setActionFeedback] = useState("");
  const [controlHintDismissed, setControlHintDismissed] = useState(false);
  const [studentPromotion, setStudentPromotion] = useState<{
    from: Square;
    to: Square;
    choices: PieceSymbol[];
  } | null>(null);
  const channelRef = useRef<
    ReturnType<typeof createStudentLiveSessionChannel> | null
  >(null);

  const stopLiveSession = useCallback(() => {
    setEnded(true);
    setSharing(false);
    pendingActionsRef.current.clear();
    writeControlRequestCooldown(sessionId, 0);
    setStudentPromotion(null);
    if (authoritativeStateRef.current) {
      liveStateRef.current = {
        ...authoritativeStateRef.current,
        studentControl: false,
      };
      authoritativeStateRef.current = liveStateRef.current;
      setLiveState(liveStateRef.current);
    }
  }, [sessionId]);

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
          writeControlRequestCooldown(sessionId, 0);
          pendingActionsRef.current.clear();
          setStudentPromotion(null);
          if (authoritativeStateRef.current) {
            liveStateRef.current = {
              ...authoritativeStateRef.current,
              studentControl: false,
            };
            authoritativeStateRef.current = liveStateRef.current;
            setLiveState(liveStateRef.current);
          }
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
        authoritativeStateRef.current = accepted;
        const displayedState = reconcilePendingLiveActions(
          pendingActionsRef.current,
          accepted,
        );
        liveStateRef.current = displayedState;
        setLiveState(displayedState);
        setSharing(true);
        if (accepted.studentControl) {
          writeControlRequestCooldown(sessionId, 0);
        }
        else setStudentPromotion(null);
        lastStateSyncAtRef.current = Date.now();
        if (!detachedRef.current) {
          setLocalChapterId(accepted.chapterId);
          setLocalPath(displayedState.path);
        }
      },
      onEnded(message: unknown) {
        if (validateLiveEndedMessage(message, coachId)) stopLiveSession();
      },
      onRejected(message: unknown) {
        const rejection = validateLiveRejectedMessage(message, coachId);
        if (rejection) {
          if (pendingActionsRef.current.delete(rejection.actionId)) {
            pendingActionsRef.current.clear();
            if (authoritativeStateRef.current) {
              liveStateRef.current = authoritativeStateRef.current;
              setLiveState(authoritativeStateRef.current);
            }
          }
          setActionFeedback(getStudentActionMessage(rejection.reason));
        }
      },
      onControlNotice(message: unknown) {
        const notice = validateLiveControlNoticeMessage(message, coachId);
        if (notice) setActionFeedback(notice.message);
      },
      onSessionUpdate(record: unknown) {
        if (!isRecord(record)) return;
        if (record.status === "ended") {
          stopLiveSession();
          return;
        }
        if (typeof record.updated_at === "string") {
          lastActivityAtRef.current = record.updated_at;
          if (Date.now() - Date.parse(record.updated_at) >= LIVE_SESSION_IDLE_MS) {
            stopLiveSession();
            return;
          }
        }
        if (record.sharing === false) {
          setSharing(false);
          pendingActionsRef.current.clear();
          writeControlRequestCooldown(sessionId, 0);
          if (authoritativeStateRef.current) {
            liveStateRef.current = {
              ...authoritativeStateRef.current,
              studentControl: false,
            };
            authoritativeStateRef.current = liveStateRef.current;
            pendingActionsRef.current.clear();
            setLiveState(liveStateRef.current);
          }
        } else if (record.sharing === true) setSharing(true);
        const snapshot = validateLiveState(record.state, chapterIds);
        if (snapshot?.sharing) {
          const enabled = record.sharing === true && record.student_control === true;
          const current = authoritativeStateRef.current ?? liveStateRef.current;
          if (current) {
            const authoritative = current;
            liveStateRef.current = {
              ...authoritative,
              studentControl: enabled,
            };
            authoritativeStateRef.current = liveStateRef.current;
            if (!enabled) {
              pendingActionsRef.current.clear();
              writeControlRequestCooldown(sessionId, 0);
            }
            if (!enabled) setStudentPromotion(null);
            if (pendingActionsRef.current.size > 0) {
              liveStateRef.current = {
                ...[...pendingActionsRef.current.values()].at(-1)!,
                studentControl: enabled,
              };
            }
            setLiveState(liveStateRef.current);
          }
          const parsed = parsedChapters.get(snapshot.chapterId);
          const node = parsed?.ok && snapshot.path
            ? getNodeForPath(parsed.tree, snapshot.path)
            : null;
          const pathIsUsable = snapshot.path === null || Boolean(
            node && (snapshot.tempLine.length > 0 || node.fen === snapshot.fen),
          );
          const acceptedSnapshot = acceptLiveSnapshot(
            snapshot,
            sequenceRef.current,
            pathIsUsable,
          );
          if (!acceptedSnapshot) return;
          const accepted = {
            ...acceptedSnapshot,
            studentControl: enabled,
          };
          authoritativeStateRef.current = accepted;
          const displayedState = reconcilePendingLiveActions(
            pendingActionsRef.current,
            accepted,
          );
          lastStateSyncAtRef.current = Date.now();
          sequenceRef.current = accepted.seq;
          liveStateRef.current = displayedState;
          setLiveState(displayedState);
          if (enabled) {
            writeControlRequestCooldown(sessionId, 0);
          }
          if (!detachedRef.current) {
            setLocalChapterId(displayedState.chapterId);
            setLocalPath(displayedState.path);
          }
        }
      },
    }),
    [chapterIds, coachId, parsedChapters, sessionId, stopLiveSession],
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
        onRejected(message) {
          if (active) channelCallbacks.onRejected(message);
        },
        onControlNotice(message) {
          if (active) channelCallbacks.onControlNotice(message);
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
        stopLiveSession();
      }
    }, 60_000);
    return () => window.clearInterval(expiry);
  }, [stopLiveSession, updatedAt]);

  useEffect(() => {
    const updateStarted = () =>
      setStartedMinutes(Math.max(0, Math.floor((Date.now() - Date.parse(startedAt)) / 60_000)));
    updateStarted();
    const timer = window.setInterval(updateStarted, 60_000);
    return () => window.clearInterval(timer);
  }, [startedAt]);

  useEffect(() => {
    const timer = window.setInterval(() => setControlNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);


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
  const visibleShapes: BoardShape[] = followingState
    ? liveState.shapes.map((shape) => ({
        orig: shape.orig as BoardShape["orig"],
        ...(shape.dest ? { dest: shape.dest as BoardShape["dest"] } : {}),
        brush: shape.brush,
      }))
    : currentNode
      ? [
          ...currentNode.arrows.map((arrow) => ({
            orig: arrow.from,
            dest: arrow.to,
            brush: arrow.color,
            by: "coach" as const,
          })),
          ...currentNode.highlights.map((highlight) => ({
            orig: highlight.square,
            brush: highlight.color,
            by: "coach" as const,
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
  const canControl = Boolean(
    followingState &&
    !ended &&
    !detached &&
    sharing &&
    coachOnline &&
    connectionStatus === "connected" &&
    liveState?.studentControl,
  );
  const showControlHint = canControl && !detached && !controlHintDismissed;
  const legalDests = canControl ? getLegalDestinationsFromFen(boardFen) : undefined;
  const coachChapter = liveState ? chapterById.get(liveState.chapterId) : null;
  const coachTreeResult = coachChapter
    ? parsedChapters.get(coachChapter.id)
    : null;
  const coachTree = coachTreeResult?.ok ? coachTreeResult.tree : null;
  const coachMoveNumber = liveState?.path && coachTree
    ? Math.ceil((getNodeForPath(coachTree, liveState.path)?.ply ?? 0) / 2)
    : 0;
  const tempLine = followingState ? liveState.tempLine : [];
  const firstPath = useMemo<PgnPath | null>(
    () => (tree?.moves.length ? [0] : null),
    [tree],
  );
  const lastPath = useMemo<PgnPath | null>(
    () => (tree?.moves.length ? [tree.moves.length - 1] : null),
    [tree],
  );
  const previousPath = tree && currentPath
    ? getPreviousPath(tree, currentPath)
    : null;
  const nextPath = tree
    ? currentPath
      ? getNextPath(tree, currentPath)
      : firstPath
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

  const sendLiveAction = useCallback(
    (action: LiveActionRequest) => {
      const current = liveStateRef.current;
      const channel = channelRef.current;
      if (!canControl || !current || !channel) return false;
      const payload: LiveActionPayload = {
        ...action,
        actionId: crypto.randomUUID(),
        baseFen: current.fen,
      };
      const optimisticState = getOptimisticStudentState(
        current,
        payload,
        parsedChapters,
      );
      if (optimisticState) {
        pendingActionsRef.current.set(payload.actionId, optimisticState);
        liveStateRef.current = optimisticState;
        setLiveState(optimisticState);
      }
      if (action.kind === "goto") setLocalPath(action.path);
      setActionFeedback("");
      void channel.sendAction(payload).then((status) => {
        if (status !== "ok") {
          if (pendingActionsRef.current.delete(payload.actionId)) {
            pendingActionsRef.current.clear();
            if (authoritativeStateRef.current) {
              liveStateRef.current = authoritativeStateRef.current;
              setLiveState(authoritativeStateRef.current);
            }
          }
          setActionFeedback("Could not send your move. Reconnecting...");
        }
      }).catch(() => {
        if (pendingActionsRef.current.delete(payload.actionId)) {
          pendingActionsRef.current.clear();
          if (authoritativeStateRef.current) {
            liveStateRef.current = authoritativeStateRef.current;
            setLiveState(authoritativeStateRef.current);
          }
        }
        setActionFeedback("Could not send your move. Reconnecting...");
      });
      return true;
    },
    [canControl, parsedChapters],
  );

  const onStudentMove = useCallback(
    (from: Square, to: Square) => {
      const current = liveStateRef.current;
      if (!current || !canControl) return false;
      const game = new Chess(current.fen);
      const promotionChoices = game
        .moves({ square: from, verbose: true })
        .filter((move) => move.to === to && move.promotion)
        .map((move) => move.promotion as PieceSymbol);
      if (promotionChoices.length > 0) {
        setStudentPromotion({ from, to, choices: promotionChoices });
        return false;
      }
      sendLiveAction({ kind: "move", from, to });
      return false;
    },
    [canControl, sendLiveAction],
  );

  const onStudentShapes = useCallback(
    (shapes: BoardShape[]) => {
      const current = liveStateRef.current;
      if (!current) return;
      const coachShapes = current.shapes.filter((shape) => shape.by === "coach");
      sendLiveAction({
        kind: "shapes",
        shapes: shapes
          .filter((shape) => !coachShapes.some((coachShape) => sameLiveShape(coachShape, shape)))
          .map((shape) => ({
            orig: shape.orig,
            ...(shape.dest ? { dest: shape.dest } : {}),
            brush: shape.brush ?? "green",
          })),
      });
    },
    [sendLiveAction],
  );

  const onSelectMove = useCallback(
    (path: PgnPath) => {
      if (canControl) {
        setLocalPath(path);
        sendLiveAction({ kind: "goto", path });
      } else if (!detached) void setLookingAround(true, path);
      else setLocalPath(path);
    },
    [canControl, detached, sendLiveAction, setLookingAround],
  );

  const navigateToPath = useCallback(
    (path: PgnPath | null) => {
      if (canControl) sendLiveAction({ kind: "goto", path });
      else if (detached) setLocalPath(path);
      else void setLookingAround(true, path);
    },
    [canControl, detached, sendLiveAction, setLookingAround],
  );

  useEffect(() => {
    if (ended || !tree) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("input, textarea, select, [contenteditable=true]")
      ) {
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      switch (event.key) {
        case "ArrowLeft":
          event.preventDefault();
          if (previousPath) navigateToPath(previousPath);
          break;
        case "ArrowRight":
          event.preventDefault();
          if (nextPath) navigateToPath(nextPath);
          break;
        case "Home":
          event.preventDefault();
          navigateToPath(null);
          break;
        case "End":
          if (!lastPath) return;
          event.preventDefault();
          navigateToPath(lastPath);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [ended, lastPath, navigateToPath, nextPath, previousPath, tree]);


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

        <section
          className={`student-live-board-area${showControlHint ? " has-control-hint" : ""}`}
          aria-label="Coach board"
        >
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
              {detached ? `Coach is on move ${coachMoveNumber}` : "Following your coach"}
            </span>
            {canControl && (
              <span className="student-live-control-badge">You can move and draw</span>
            )}
            {!canControl && !detached && sharing ? (
              <button
                type="button"
                className="student-live-detach-button"
                disabled={!coachOnline || connectionStatus !== "connected" || requestSent}
                onClick={() => {
                  const now = Date.now();
                  if (getControlRequestCooldown(sessionId) > now) return;
                  const cooldownUntil = now + 60_000;
                  writeControlRequestCooldown(sessionId, cooldownUntil);
                  setActionFeedback("");
                  void channelRef.current?.requestControl().then((status) => {
                    if (status !== "ok") {
                      writeControlRequestCooldown(sessionId, 0);
                      setActionFeedback("Could not send your request. Please try again.");
                    }
                  }).catch(() => {
                    writeControlRequestCooldown(sessionId, 0);
                    setActionFeedback("Could not send your request. Please try again.");
                  });
                }}
              >
                {requestSent ? "Request sent" : "Ask to move"}
              </button>
            ) : null}
            <button
              type="button"
              className="student-live-detach-button"
              onClick={() => void setLookingAround(!detached)}
            >
              {detached ? "Back to coach" : "Look around by yourself"}
            </button>
          </div>
          {showControlHint && (
            <div className="student-live-control-hint" role="status">
              <div>
                <strong>Your coach gave you the board.</strong>
                <span>
                  Move a piece, or right-click to draw arrows and circles. Your coach sees everything you do.
                </span>
              </div>
              <button
                type="button"
                aria-label="Dismiss board instructions"
                onClick={() => setControlHintDismissed(true)}
              >
                OK
              </button>
            </div>
          )}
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
                drawing={canControl ? "save" : "temporary"}
                positionKey={`${currentChapter?.id ?? ""}:${currentPath?.join(".") ?? "start"}:${followingState ? liveState?.fen : boardFen}`}
                symbolsHostId="student-live-board-symbols"
                viewOnly={!canControl}
                legalDests={legalDests}
                onMove={canControl ? onStudentMove : undefined}
                onShapesChange={canControl ? onStudentShapes : undefined}
                showSymbols={false}
              />
            </div>
            {studentPromotion && canControl && (
              <div className="student-live-promotion" role="group" aria-label="Choose promotion piece">
                <span>Promote pawn to</span>
                {studentPromotion.choices.map((piece) => (
                  <button
                    key={piece}
                    type="button"
                    aria-label={`Promote to ${piece.toUpperCase()}`}
                    onClick={() => {
                      sendLiveAction({
                        kind: "move",
                        from: studentPromotion.from,
                        to: studentPromotion.to,
                        promotion: piece as "q" | "r" | "b" | "n",
                      });
                      setStudentPromotion(null);
                    }}
                  >
                    {piece.toUpperCase()}
                  </button>
                ))}
                <button type="button" onClick={() => setStudentPromotion(null)}>
                  Cancel
                </button>
              </div>
            )}
            {!sharing && (
              <div className="student-live-paused-overlay" role="status">
                <p>Your coach paused sharing</p>
                <span>The last position is still shown.</span>
              </div>
            )}
          </div>
          {tree && (
            <nav className="student-live-board-navigation" aria-label="Move navigation">
              <button
                type="button"
                aria-label="First move"
                disabled={!currentPath}
                onClick={() => navigateToPath(null)}
              >
                |&lt;
              </button>
              <button
                type="button"
                aria-label="Previous move"
                disabled={!previousPath}
                onClick={() => previousPath && navigateToPath(previousPath)}
              >
                &lt;
              </button>
              <button
                type="button"
                aria-label="Next move"
                disabled={!nextPath}
                onClick={() => nextPath && navigateToPath(nextPath)}
              >
                &gt;
              </button>
              <button
                type="button"
                aria-label="Last move"
                disabled={!lastPath}
                onClick={() => lastPath && navigateToPath(lastPath)}
              >
                &gt;|
              </button>
            </nav>
          )}
          {actionFeedback && (
            <p className="student-live-connection" role="status">
              {actionFeedback}
            </p>
          )}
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
            {(detached || canControl) && tree && (
              <div className="student-live-local-navigation">
                <button
                  type="button"
                  disabled={!previousPath}
                  onClick={() => previousPath && navigateToPath(previousPath)}
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={!nextPath}
                  onClick={() => nextPath && navigateToPath(nextPath)}
                >
                  Next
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

function getStudentActionMessage(reason: string): string {
  switch (reason) {
    case "not_allowed":
      return "Your coach has not enabled board control.";
    case "illegal":
      return "That move or position is not available in this study.";
    case "stale":
      return "Your coach moved first. The board has been restored.";
    case "paused":
      return "Your coach paused sharing. Your changes won’t be sent.";
    case "rate_limited":
      return "Please wait a moment before making another board change.";
    default:
      return "Your action could not be applied.";
  }
}

function getOptimisticStudentState(
  state: LiveStatePayload,
  action: LiveActionPayload,
  parsedChapters: Map<string, ReturnType<typeof parsePgn>>,
): LiveStatePayload | null {
  if (action.kind === "shapes") {
    return {
      ...state,
      shapes: mergeLiveShapesByOwner(state.shapes, "student", action.shapes),
    };
  }

  if (action.kind === "goto") {
    const parsed = parsedChapters.get(state.chapterId);
    if (!parsed?.ok) return null;
    const node = action.path ? getNodeForPath(parsed.tree, action.path) : null;
    if (action.path && !node) return null;
    return {
      ...state,
      path: action.path === null ? null : [...action.path],
      fen: node?.fen ?? parsed.tree.initialFen,
      lastMove: node ? [node.from, node.to] : null,
      shapes: [],
      badge: null,
      tempLine: [],
    };
  }

  try {
    const game = new Chess(state.fen);
    const move = game.move({
      from: action.from,
      to: action.to,
      ...(action.promotion ? { promotion: action.promotion } : {}),
    });
    return {
      ...state,
      fen: game.fen(),
      lastMove: [move.from, move.to],
      shapes: [],
      badge: null,
      tempLine: [...state.tempLine, move.san],
    };
  } catch {
    return null;
  }
}

function getLegalDestinationsFromFen(fen: string): Map<Square, Square[]> {
  const game = new Chess(fen);
  const destinations = new Map<Square, Square[]>();
  for (const move of game.moves({ verbose: true })) {
    const current = destinations.get(move.from) ?? [];
    current.push(move.to);
    destinations.set(move.from, current);
  }
  return destinations;
}

const CONTROL_REQUEST_COOLDOWN_EVENT = "live-control-request-cooldown";

function getControlRequestCooldown(sessionId: string): number {
  if (typeof window === "undefined") return 0;
  const value = Number(window.sessionStorage.getItem(`live-control-request:${sessionId}`));
  return Number.isFinite(value) && value > Date.now() ? value : 0;
}

function getServerControlRequestCooldown(): number {
  return 0;
}

function writeControlRequestCooldown(sessionId: string, value: number): void {
  if (value > Date.now()) {
    window.sessionStorage.setItem(`live-control-request:${sessionId}`, String(value));
  } else {
    window.sessionStorage.removeItem(`live-control-request:${sessionId}`);
  }
  window.dispatchEvent(
    new CustomEvent(CONTROL_REQUEST_COOLDOWN_EVENT, { detail: { sessionId } }),
  );
}

function subscribeToControlRequestCooldown(
  sessionId: string,
  notify: () => void,
): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === `live-control-request:${sessionId}`) notify();
  };
  const onCooldownUpdate = (event: Event) => {
    if (event instanceof CustomEvent && event.detail?.sessionId === sessionId) notify();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CONTROL_REQUEST_COOLDOWN_EVENT, onCooldownUpdate);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CONTROL_REQUEST_COOLDOWN_EVENT, onCooldownUpdate);
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}