import { createClient } from "@/supabase/client";
import type {
  LiveActionPayload,
  LiveControlNoticePayload,
  LiveEndedPayload,
  LivePresence,
  LiveRejectedPayload,
  LiveStateEventPayload,
} from "./types";
import {
  getLiveReconnectDelay,
  shouldReconnectLiveChannel,
} from "./reconnect";

export function createLiveSessionChannel(
  sessionId: string,
  coachId: string,
  callbacks: {
    onStatus: (status: string, error?: string) => void;
    onPresence: (presence: LivePresence[]) => void;
    onRequestState: () => void;
    onStudentAction: (payload: unknown) => void;
    onControlRequest: (payload: unknown) => void;
  },
) {
  const supabase = createClient();
  let channel: ReturnType<typeof createChannel> | null = null;
  let disposed = false;
  let reconnectTimer: number | null = null;
  let reconnectAttempt = 0;
  let reconnecting = false;

  function createChannel() {
    const nextChannel = supabase.channel(`session:${sessionId}`, {
      config: { private: true, presence: { key: coachId } },
    });
    nextChannel
      .on("broadcast", { event: "request_state" }, () => callbacks.onRequestState())
      .on("broadcast", { event: "action" }, (payload) => callbacks.onStudentAction(payload))
      .on("broadcast", { event: "control_request" }, (payload) => callbacks.onControlRequest(payload))
      .on("presence", { event: "sync" }, () => {
        const state = nextChannel.presenceState<LivePresence>();
        callbacks.onPresence(Object.values(state).flat());
      });
    return nextChannel;
  }

  function scheduleReconnect() {
    if (disposed || reconnecting || reconnectTimer !== null) return;
    reconnectAttempt += 1;
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      void reconnectChannel();
    }, getLiveReconnectDelay(reconnectAttempt));
  }

  async function reconnectChannel() {
    if (disposed || reconnecting) return;
    reconnecting = true;
    const previousChannel = channel;
    channel = null;
    try {
      if (previousChannel) await supabase.removeChannel(previousChannel);
    } finally {
      reconnecting = false;
    }
    if (!disposed) await subscribeToChannel();
  }

  async function subscribeToChannel(throwOnError = false) {
    if (disposed) return;
    try {
      await supabase.realtime.setAuth();
      if (disposed) return;
      const currentChannel = createChannel();
      channel = currentChannel;
      currentChannel.subscribe(async (status, error) => {
        if (disposed || channel !== currentChannel) return;
        if (status === "SUBSCRIBED") {
          reconnectAttempt = 0;
          if (reconnectTimer !== null) {
            window.clearTimeout(reconnectTimer);
            reconnectTimer = null;
          }
          try {
            const presenceStatus = await currentChannel.track({ role: "coach" } satisfies LivePresence);
            if (presenceStatus !== "ok") {
              throw new Error("Could not track coach presence.");
            }
            callbacks.onStatus(status);
          } catch (cause) {
            callbacks.onStatus(
              "CHANNEL_ERROR",
              cause instanceof Error ? cause.message : "Could not track presence.",
            );
            scheduleReconnect();
          }
          return;
        }
        callbacks.onStatus(status, error?.message);
        if (shouldReconnectLiveChannel(status)) scheduleReconnect();
      });
    } catch (cause) {
      callbacks.onStatus(
        "CHANNEL_ERROR",
        cause instanceof Error ? cause.message : "Could not connect to the live session.",
      );
      scheduleReconnect();
      if (throwOnError) throw cause;
    }
  }

  return {
    async subscribe() {
      await subscribeToChannel(true);
    },
    async sendState(payload: LiveStateEventPayload) {
      if (!channel) return "error";
      return channel.send({
        type: "broadcast",
        event: "state",
        payload: { ...payload, senderId: coachId },
      });
    },
    async sendEnded(payload: LiveEndedPayload) {
      if (!channel) return "error";
      return channel.send({
        type: "broadcast",
        event: "ended",
        payload: { ...payload, senderId: coachId },
      });
    },
    async sendRejected(payload: LiveRejectedPayload) {
      if (!channel) return "error";
      return channel.send({
        type: "broadcast",
        event: "rejected",
        payload: { ...payload, senderId: coachId },
      });
    },
    async sendControlNotice(payload: LiveControlNoticePayload) {
      if (!channel) return "error";
      return channel.send({
        type: "broadcast",
        event: "control_notice",
        payload: { ...payload, senderId: coachId },
      });
    },
    async close() {
      disposed = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (channel) await supabase.removeChannel(channel);
    },
  };
}

export async function broadcastLiveSessionStarted(
  studentId: string,
  sessionId: string,
) {
  const supabase = createClient();
  const channel = supabase.channel(`student-live:${studentId}`, {
    config: { private: true },
  });

  try {
    await supabase.realtime.setAuth();
    await new Promise<void>((resolve, reject) => {
      let finished = false;
      let timeout = 0;
      const finish = (error?: Error) => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timeout);
        if (error) reject(error);
        else resolve();
      };
      timeout = window.setTimeout(
        () => finish(new Error("Timed out notifying the student.")),
        5_000,
      );

      channel.subscribe(async (status, error) => {
        if (status === "SUBSCRIBED") {
          try {
            const sendStatus = await channel.send({
              type: "broadcast",
              event: "session_started",
              payload: { sessionId },
            });
            if (sendStatus !== "ok") {
              throw new Error("Could not send the live-session notification.");
            }
            finish();
          } catch (cause) {
            finish(
              cause instanceof Error
                ? cause
                : new Error("Could not send the live-session notification."),
            );
          }
          return;
        }
        if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          finish(
            new Error(error?.message ?? "Could not join the notification channel."),
          );
        }
      });
    });
  } finally {
    await supabase.removeChannel(channel);
  }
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
    onRejected: (payload: unknown) => void;
    onControlNotice: (payload: unknown) => void;
    onSessionUpdate: (record: unknown) => void;
  },
) {
  const supabase = createClient();
  let detached = false;
  let subscribed = false;
  let channel: ReturnType<typeof createChannel> | null = null;
  let disposed = false;
  let reconnectTimer: number | null = null;
  let reconnectAttempt = 0;
  let reconnecting = false;

  function createChannel() {
    const nextChannel = supabase.channel(`session:${sessionId}`, {
      config: { private: true, presence: { key: studentId } },
    });
    nextChannel
      .on("broadcast", { event: "state" }, (payload) => callbacks.onState(payload))
      .on("broadcast", { event: "ended" }, (payload) => callbacks.onEnded(payload))
      .on("broadcast", { event: "rejected" }, (payload) => callbacks.onRejected(payload))
      .on("broadcast", { event: "control_notice" }, (payload) => callbacks.onControlNotice(payload))
      .on("presence", { event: "sync" }, () => {
        const state = nextChannel.presenceState<LivePresence>();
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
    return nextChannel;
  }

  function scheduleReconnect() {
    if (disposed || reconnecting || reconnectTimer !== null) return;
    reconnectAttempt += 1;
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      void reconnectChannel();
    }, getLiveReconnectDelay(reconnectAttempt));
  }

  async function reconnectChannel() {
    if (disposed || reconnecting) return;
    reconnecting = true;
    const previousChannel = channel;
    channel = null;
    try {
      if (previousChannel) await supabase.removeChannel(previousChannel);
    } finally {
      reconnecting = false;
    }
    if (!disposed) await subscribeToChannel();
  }

  async function subscribeToChannel(throwOnError = false) {
    if (disposed) return;
    try {
      await supabase.realtime.setAuth();
      if (disposed) return;
      const currentChannel = createChannel();
      channel = currentChannel;
      currentChannel.subscribe(async (status, error) => {
        if (disposed || channel !== currentChannel) return;
        if (status === "SUBSCRIBED") {
          reconnectAttempt = 0;
          if (reconnectTimer !== null) {
            window.clearTimeout(reconnectTimer);
            reconnectTimer = null;
          }
          subscribed = true;
          try {
            const presenceStatus = await currentChannel.track(presence());
            if (presenceStatus !== "ok") {
              throw new Error("Could not track student presence.");
            }
            callbacks.onStatus(status);
            await currentChannel.send({
              type: "broadcast",
              event: "request_state",
              payload: { senderId: studentId },
            });
          } catch (cause) {
            subscribed = false;
            callbacks.onStatus(
              "CHANNEL_ERROR",
              cause instanceof Error ? cause.message : "Could not join the live session.",
            );
            scheduleReconnect();
          }
          return;
        }
        subscribed = false;
        callbacks.onStatus(status, error?.message);
        if (shouldReconnectLiveChannel(status)) scheduleReconnect();
      });
    } catch (cause) {
      subscribed = false;
      callbacks.onStatus(
        "CHANNEL_ERROR",
        cause instanceof Error ? cause.message : "Could not join the live session.",
      );
      scheduleReconnect();
      if (throwOnError) throw cause;
    }
  }

  const presence = (): LivePresence => ({
    role: "student",
    name: studentName,
    detached,
  });

  return {
    async subscribe() {
      await subscribeToChannel(true);
    },
    async setDetached(nextDetached: boolean) {
      detached = nextDetached;
      if (!subscribed || !channel) return;
      const status = await channel.track(presence());
      if (status !== "ok") throw new Error("Could not update student presence.");
    },
    async requestState() {
      if (!channel) return "error";
      return channel.send({
        type: "broadcast",
        event: "request_state",
        payload: { senderId: studentId },
      });
    },
    async sendAction(payload: LiveActionPayload) {
      if (!channel) return "error";
      return channel.send({
        type: "broadcast",
        event: "action",
        payload: { ...payload, senderId: studentId },
      });
    },
    async requestControl() {
      if (!channel) return "error";
      return channel.send({
        type: "broadcast",
        event: "control_request",
        payload: { senderId: studentId },
      });
    },
    async close() {
      disposed = true;
      subscribed = false;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (channel) await supabase.removeChannel(channel);
    },
  };
}