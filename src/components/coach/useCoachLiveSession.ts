"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createLiveSessionChannel } from "@/src/lib/live/channel";
import { buildLiveStatePayload } from "@/src/lib/live/state";
import type {
  LivePresence,
  LiveSharingPausedPayload,
  LiveStateInput,
  LiveStatePayload,
} from "@/src/lib/live/types";
import {
  saveLiveState,
  setLiveSharing,
  setLiveStudentControl,
} from "@/src/lib/data/live-session-actions";
import {
  createSerialLiveActionQueue,
  LiveActionRateLimiter,
  processStudentAction,
  validateLiveControlRequestMessage,
  validateLiveStudentActionMessage,
} from "@/src/lib/live/student-control";
import type { LiveActionPayload } from "@/src/lib/live/types";

export interface LiveSessionClientInfo {
  id: string;
  startedAt: string;
  sharing: boolean;
  lastSequence: number;
  studentControl: boolean;
  initialState: LiveStatePayload | null;
}

interface CoachLiveHandlers {
  studentId: string | null;
  resolvePath: (chapterId: string, path: number[] | null) => {
    fen: string;
    lastMove: [string, string] | null;
  } | null;
  onStudentActionState?: (state: LiveStateInput, action: LiveActionPayload) => void;
}

export function useCoachLiveSession(
  session: LiveSessionClientInfo | null,
  coachId: string,
  handlers: CoachLiveHandlers,
) {
  const channelRef = useRef<ReturnType<typeof createLiveSessionChannel> | null>(null);
  const latestInputRef = useRef<LiveStateInput | null>(session?.initialState ?? null);
  const lastSequenceRef = useRef(session?.lastSequence ?? 0);
  const sharingRef = useRef(session?.sharing ?? false);
  const studentControlRef = useRef(session?.studentControl ?? false);
  const presenceRef = useRef<LivePresence[]>([]);
  const handlersRef = useRef(handlers);
  const rateLimiterRef = useRef(new LiveActionRateLimiter());
  const lastControlRequestAtRef = useRef(0);
  const suppressControlRequestUntilRef = useRef(0);
  const readyRef = useRef(false);
  const lastBroadcastAtRef = useRef(0);
  const lastSavedAtRef = useRef(0);
  const pendingBroadcastRef = useRef<LiveStatePayload | null>(null);
  const pendingSaveRef = useRef<LiveStatePayload | null>(null);
  const broadcastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const [sharing, setSharing] = useState(session?.sharing ?? false);
  const [studentControl, setStudentControlState] = useState(session?.studentControl ?? false);
  const [controlRequestPending, setControlRequestPending] = useState(false);
  const [status, setStatus] = useState<"connecting" | "connected" | "reconnecting">(
    session ? "connecting" : "connected",
  );
  const [presence, setPresence] = useState<LivePresence[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const sendPayload = useCallback(async (payload: LiveStatePayload | LiveSharingPausedPayload) => {
    if (!readyRef.current || !channelRef.current) return;
    const result = await channelRef.current.sendState(payload);
    if (result !== "ok") setStatus("reconnecting");
  }, []);

  const nextSequence = useCallback(() => {
    const sequence = Math.max(Date.now(), lastSequenceRef.current + 1);
    lastSequenceRef.current = sequence;
    return sequence;
  }, []);

  const buildCurrentPayload = useCallback((input: LiveStateInput) => {
    return buildLiveStatePayload({
      ...input,
      studentControl: studentControlRef.current,
    }, nextSequence());
  }, [nextSequence]);

  const sendLatestState = useCallback(async () => {
    const input = latestInputRef.current;
    if (!input || !sharingRef.current) return;
    const payload = buildCurrentPayload(input);
    await sendPayload(payload);
  }, [buildCurrentPayload, sendPayload]);

  const sessionId = session?.id;

  const publishState = useCallback(
    (input: LiveStateInput) => {
      latestInputRef.current = {
        ...input,
        studentControl: studentControlRef.current,
      };
      if (!session || !sharingRef.current) return;
      const payload = buildCurrentPayload(latestInputRef.current);
      const now = Date.now();
      const broadcastDelay = Math.max(0, 50 - (now - lastBroadcastAtRef.current));
      pendingBroadcastRef.current = payload;
      if (broadcastDelay === 0) {
        pendingBroadcastRef.current = null;
        lastBroadcastAtRef.current = now;
        void sendPayload(payload);
      } else if (broadcastTimerRef.current === null) {
        broadcastTimerRef.current = window.setTimeout(() => {
          broadcastTimerRef.current = null;
          const pending = pendingBroadcastRef.current;
          pendingBroadcastRef.current = null;
          if (pending && sharingRef.current) {
            lastBroadcastAtRef.current = Date.now();
            void sendPayload(pending);
          }
        }, broadcastDelay);
      }

      const saveDelay = Math.max(0, 1500 - (now - lastSavedAtRef.current));
      pendingSaveRef.current = payload;
      if (saveDelay === 0) {
        pendingSaveRef.current = null;
        lastSavedAtRef.current = now;
        void saveLiveState(session.id, payload).catch((cause) => {
          setError(cause instanceof Error ? cause.message : "Could not save live state.");
        });
      } else if (saveTimerRef.current === null) {
        saveTimerRef.current = window.setTimeout(() => {
          saveTimerRef.current = null;
          const pending = pendingSaveRef.current;
          pendingSaveRef.current = null;
          if (pending && sharingRef.current) {
            lastSavedAtRef.current = Date.now();
            void saveLiveState(session.id, pending).catch((cause) => {
              setError(cause instanceof Error ? cause.message : "Could not save live state.");
            });
          }
        }, saveDelay);
      }
    },
    [buildCurrentPayload, sendPayload, session, setError],
  );

  const handleStudentAction = useCallback(async (action: LiveActionPayload, senderId: string) => {
    const input = latestInputRef.current;
    const result = input
      ? processStudentAction(input, action, {
          senderId,
          studentId: handlersRef.current.studentId ?? "",
          sharing: sharingRef.current,
          studentControl: studentControlRef.current,
          detached: presenceRef.current.some(
            (item) => item.role === "student" && item.lookingAround === true,
          ),
          now: Date.now(),
          rateLimiter: rateLimiterRef.current,
          resolvePath: (path) =>
            handlersRef.current.resolvePath(input.chapterId, path),
        })
      : { ok: false as const, reason: "not_allowed" as const };

    if (result.ok) {
      const nextState = {
        ...result.state,
        studentControl: studentControlRef.current,
      };
      handlersRef.current.onStudentActionState?.(nextState, action);
      publishState(nextState);
      return;
    }
    await channelRef.current?.sendRejected({ actionId: action.actionId, reason: result.reason });
  }, [publishState]);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    const actionQueue = createSerialLiveActionQueue(
      ({ action, senderId }: { action: LiveActionPayload; senderId: string }) =>
        handleStudentAction(action, senderId),
    );
    const connection = createLiveSessionChannel(sessionId, coachId, {
      onStatus: (nextStatus, message) => {
        if (!active) return;
        if (nextStatus === "SUBSCRIBED") {
          readyRef.current = true;
          setStatus("connected");
          setError("");
          void sendLatestState();
        } else {
          readyRef.current = false;
          setStatus("reconnecting");
          if (message) setError(message);
        }
      },
      onPresence: (nextPresence) => {
        if (active) {
          presenceRef.current = nextPresence;
          setPresence(nextPresence);
        }
      },
      onRequestState: () => {
        if (sharingRef.current) void sendLatestState();
        else void sendPayload({ sharing: false });
      },
      onStudentAction: (message) => {
        const studentId = handlersRef.current.studentId;
        if (!active || !studentId) return;
        const action = validateLiveStudentActionMessage(message, studentId);
        if (action) void actionQueue({ action, senderId: studentId });
      },
      onControlRequest: (message) => {
        const studentId = handlersRef.current.studentId;
        if (
          !active ||
          !studentId ||
          !validateLiveControlRequestMessage(message, studentId)
        ) {
          return;
        }
        const now = Date.now();
        if (
          now < suppressControlRequestUntilRef.current ||
          now - lastControlRequestAtRef.current < 60_000
        ) return;
        lastControlRequestAtRef.current = now;
        if (!sharingRef.current || !latestInputRef.current) {
          void channelRef.current?.sendControlNotice({
            message: "Your coach is not ready yet",
          });
          return;
        }
        setControlRequestPending(true);
      },
    });
    channelRef.current = connection;
    void connection.subscribe().catch((cause) => {
      if (active) {
        setStatus("reconnecting");
        setError(cause instanceof Error ? cause.message : "Could not connect to the live session.");
      }
    });

    return () => {
      active = false;
      readyRef.current = false;
      channelRef.current = null;
      if (broadcastTimerRef.current !== null) {
        window.clearTimeout(broadcastTimerRef.current);
        broadcastTimerRef.current = null;
      }
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      void connection.close();
    };
  }, [coachId, handleStudentAction, sendLatestState, sendPayload, sessionId]);

  const setStudentControl = useCallback(async (enabled: boolean) => {
    if (!session) return { error: "There is no active live session." };
    if (enabled && (!sharingRef.current || !latestInputRef.current)) {
      return { error: "Share the board before enabling student control." };
    }
    if (enabled && status !== "connected") {
      return { error: "Reconnect before enabling student control." };
    }

    const previousControl = studentControlRef.current;
    const restorePreviousControl = () => {
      studentControlRef.current = previousControl;
      setStudentControlState(previousControl);
    };
    if (!enabled) {
      studentControlRef.current = false;
      setStudentControlState(false);
      setControlRequestPending(false);
    }
    setError("");
    try {
      const result = await setLiveStudentControl(session.id, enabled);
      if (result.error) {
        restorePreviousControl();
        setError(result.error);
        return result;
      }
      studentControlRef.current = enabled;
      setStudentControlState(enabled);
      setControlRequestPending(false);
      const input = latestInputRef.current;
      if (input) {
        const nextInput = {
          ...input,
          studentControl: enabled,
        };
        latestInputRef.current = nextInput;
        const payload = buildCurrentPayload(nextInput);
        await sendPayload(payload);
        const saved = await saveLiveState(session.id, payload);
        if (saved.error) setError(saved.error);
        lastSavedAtRef.current = Date.now();
      }
      return {};
    } catch (cause) {
      restorePreviousControl();
      const message = cause instanceof Error ? cause.message : "Could not change student control.";
      setError(message);
      return { error: message };
    }
  }, [buildCurrentPayload, sendPayload, session, setControlRequestPending, setError, setStudentControlState, status]);


  const toggleSharing = useCallback(async () => {
    if (!session) return { error: "There is no active live session." };
    const nextSharing = !sharingRef.current;
    setError("");
    try {
      const result = await setLiveSharing(session.id, nextSharing);
      if (result.error) {
        setError(result.error);
        return result;
      }
      sharingRef.current = nextSharing;
      setSharing(nextSharing);
      if (!nextSharing) {
        studentControlRef.current = false;
        setStudentControlState(false);
        setControlRequestPending(false);
        pendingBroadcastRef.current = null;
        pendingSaveRef.current = null;
        if (broadcastTimerRef.current !== null) {
          window.clearTimeout(broadcastTimerRef.current);
          broadcastTimerRef.current = null;
        }
        if (saveTimerRef.current !== null) {
          window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        const paused: LiveSharingPausedPayload = {
          sharing: false,
          seq: lastSequenceRef.current,
        };
        await sendPayload({ sharing: false });
        const saved = await saveLiveState(session.id, paused);
        if (saved.error) setError(saved.error);
        lastSavedAtRef.current = Date.now();
      } else {
        const input = latestInputRef.current;
        if (input) {
          const payload = buildCurrentPayload(input);
          await sendPayload(payload);
          const saved = await saveLiveState(session.id, payload);
          if (saved.error) setError(saved.error);
          lastSavedAtRef.current = Date.now();
        }
      }
      return {};
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not change live sharing.";
      setError(message);
      return { error: message };
    }
  }, [buildCurrentPayload, sendPayload, session, setControlRequestPending, setError, setSharing, setStudentControlState]);

  const broadcastEnded = useCallback(
    async (reason: string) => {
      if (channelRef.current) {
        const result = await channelRef.current.sendEnded({ reason });
        if (result !== "ok") {
          setError("The student may not have received the end-session notice.");
        }
      }
    },
    [setError],
  );

  const dismissControlRequest = useCallback(() => {
    suppressControlRequestUntilRef.current = Date.now() + 60_000;
    setControlRequestPending(false);
    void channelRef.current?.sendControlNotice({
      message: "Your coach is not ready yet",
    });
  }, [setControlRequestPending]);

  return {
    sharing,
    studentControl,
    controlRequestPending,
    dismissControlRequest,
    setStudentControl,
    status,
    presence,
    error,
    setError,
    publishState,
    toggleSharing,
    broadcastEnded,
  };
}