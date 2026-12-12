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
} from "@/src/lib/data/live-session-actions";

export interface LiveSessionClientInfo {
  id: string;
  startedAt: string;
  sharing: boolean;
  lastSequence: number;
}

export function useCoachLiveSession(
  session: LiveSessionClientInfo | null,
  coachId: string,
) {
  const channelRef = useRef<ReturnType<typeof createLiveSessionChannel> | null>(null);
  const latestInputRef = useRef<LiveStateInput | null>(null);
  const lastSequenceRef = useRef(session?.lastSequence ?? 0);
  const sharingRef = useRef(session?.sharing ?? false);
  const readyRef = useRef(false);
  const lastBroadcastAtRef = useRef(0);
  const lastSavedAtRef = useRef(0);
  const pendingBroadcastRef = useRef<LiveStatePayload | null>(null);
  const pendingSaveRef = useRef<LiveStatePayload | null>(null);
  const broadcastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const [sharing, setSharing] = useState(session?.sharing ?? false);
  const [status, setStatus] = useState<"connecting" | "connected" | "reconnecting">(
    session ? "connecting" : "connected",
  );
  const [presence, setPresence] = useState<LivePresence[]>([]);
  const [error, setError] = useState("");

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
    return buildLiveStatePayload(input, nextSequence());
  }, [nextSequence]);

  const sendLatestState = useCallback(async () => {
    const input = latestInputRef.current;
    if (!input || !sharingRef.current) return;
    const payload = buildCurrentPayload(input);
    await sendPayload(payload);
  }, [buildCurrentPayload, sendPayload]);

  const sessionId = session?.id;
  useEffect(() => {
    if (!sessionId) return;
    let active = true;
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
        if (active) setPresence(nextPresence);
      },
      onRequestState: () => {
        if (sharingRef.current) void sendLatestState();
        else void sendPayload({ sharing: false });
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
  }, [coachId, sendLatestState, sendPayload, sessionId]);

  const publishState = useCallback(
    (input: LiveStateInput) => {
      latestInputRef.current = input;
      if (!session || !sharingRef.current) return;
      const payload = buildCurrentPayload(input);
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
    [buildCurrentPayload, sendPayload, session],
  );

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
  }, [buildCurrentPayload, sendPayload, session]);

  const broadcastEnded = useCallback(
    async (reason: string) => {
      if (channelRef.current) {
        const result = await channelRef.current.sendEnded({ reason });
        if (result !== "ok") {
          setError("The student may not have received the end-session notice.");
        }
      }
    },
    [],
  );

  return {
    sharing,
    status,
    presence,
    error,
    setError,
    publishState,
    toggleSharing,
    broadcastEnded,
  };
}