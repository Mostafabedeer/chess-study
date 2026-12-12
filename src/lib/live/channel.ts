import { createClient } from "@/supabase/client";
import type { LiveEndedPayload, LivePresence, LiveStateEventPayload } from "./types";

export function createLiveSessionChannel(
  sessionId: string,
  coachId: string,
  callbacks: {
    onStatus: (status: string, error?: string) => void;
    onPresence: (presence: LivePresence[]) => void;
    onRequestState: () => void;
  },
) {
  const supabase = createClient();
  const channel = supabase.channel(`session:${sessionId}`, {
    config: { private: true, presence: { key: coachId } },
  });

  channel
    .on("broadcast", { event: "request_state" }, () => callbacks.onRequestState())
    .on("presence", { event: "sync" }, () => {
      const state = channel.presenceState<LivePresence>();
      callbacks.onPresence(Object.values(state).flat());
    });

  return {
    async subscribe() {
      await supabase.realtime.setAuth();
      channel.subscribe(async (status, error) => {
        if (status === "SUBSCRIBED") {
          try {
            const presenceStatus = await channel.track({ role: "coach" } satisfies LivePresence);
            if (presenceStatus !== "ok") {
              throw new Error("Could not track coach presence.");
            }
            callbacks.onStatus(status);
          } catch (cause) {
            callbacks.onStatus(
              "CHANNEL_ERROR",
              cause instanceof Error ? cause.message : "Could not track presence.",
            );
          }
          return;
        }
        callbacks.onStatus(status, error?.message);
      });
    },
    async sendState(payload: LiveStateEventPayload) {
      return channel.send({
        type: "broadcast",
        event: "state",
        payload: { ...payload, senderId: coachId },
      });
    },
    async sendEnded(payload: LiveEndedPayload) {
      return channel.send({
        type: "broadcast",
        event: "ended",
        payload: { ...payload, senderId: coachId },
      });
    },
    async close() {
      await supabase.removeChannel(channel);
    },
  };
}

export function createStudentLiveSessionChannel(
  sessionId: string,
  studentId: string,
  studentName: string,
  callbacks: {
    onStatus: (status: string, error?: string) => void;
    onPresence: (presence: LivePresence[]) => void;
    onState: (payload: unknown) => void;
    onEnded: (payload: unknown) => void;
    onSessionUpdate: (record: unknown) => void;
  },
) {
  const supabase = createClient();
  let detached = false;
  let subscribed = false;
  const channel = supabase.channel(`session:${sessionId}`, {
    config: { private: true, presence: { key: studentId } },
  });

  channel
    .on("broadcast", { event: "state" }, (payload) => callbacks.onState(payload))
    .on("broadcast", { event: "ended" }, (payload) => callbacks.onEnded(payload))
    .on("presence", { event: "sync" }, () => {
      const state = channel.presenceState<LivePresence>();
      callbacks.onPresence(Object.values(state).flat());
    })
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "live_sessions",
        filter: `id=eq.${sessionId}`,
      },
      (payload) => callbacks.onSessionUpdate(payload.new),
    );

  const presence = (): LivePresence => ({
    role: "student",
    name: studentName,
    detached,
  });

  return {
    async subscribe() {
      await supabase.realtime.setAuth();
      channel.subscribe(async (status, error) => {
        if (status === "SUBSCRIBED") {
          subscribed = true;
          try {
            const presenceStatus = await channel.track(presence());
            if (presenceStatus !== "ok") {
              throw new Error("Could not track student presence.");
            }
            callbacks.onStatus(status);
            await channel.send({
              type: "broadcast",
              event: "request_state",
              payload: { senderId: studentId },
            });
          } catch (cause) {
            callbacks.onStatus(
              "CHANNEL_ERROR",
              cause instanceof Error
                ? cause.message
                : "Could not join the live session.",
            );
          }
          return;
        }
        subscribed = false;
        callbacks.onStatus(status, error?.message);
      });
    },
    async setDetached(nextDetached: boolean) {
      detached = nextDetached;
      if (!subscribed) return;
      const status = await channel.track(presence());
      if (status !== "ok") throw new Error("Could not update student presence.");
    },
    async requestState() {
      return channel.send({
        type: "broadcast",
        event: "request_state",
        payload: { senderId: studentId },
      });
    },
    async close() {
      await supabase.removeChannel(channel);
    },
  };
}