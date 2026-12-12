"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/supabase/client";
import { LIVE_SESSION_IDLE_MS, type StudentLiveSessionSummary } from "./types";

const NOTIFICATION_PREFERENCE = "chessstudy-live-notifications";

export function useActiveLiveSession(studentId: string) {
  const [session, setSession] = useState<StudentLiveSessionSummary | null>(null);
  const [endedMessage, setEndedMessage] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const enableNotifications = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    let permission = Notification.permission;
    const alreadyAsked =
      window.localStorage.getItem(NOTIFICATION_PREFERENCE) === "asked";
    if (permission === "default" && !alreadyAsked) {
      try {
        permission = await Notification.requestPermission();
      } catch {
        permission = "denied";
      }
    }
    const enabled = permission === "granted";
    window.localStorage.setItem(
      NOTIFICATION_PREFERENCE,
      enabled ? "enabled" : "asked",
    );
    setNotificationsEnabled(enabled);
  }, []);

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    let currentSession: StudentLiveSessionSummary | null = null;
    let endedTimer: number | null = null;
    const supabase = createClient();
    const notificationPreferenceTimer = window.setTimeout(() => {
      setNotificationsEnabled(
        window.localStorage.getItem(NOTIFICATION_PREFERENCE) === "enabled" &&
          "Notification" in window &&
          Notification.permission === "granted",
      );
    }, 0);

    const loadActiveSession = async () => {
      const { data: row, error } = await supabase
        .from("live_sessions")
        .select("id,student_id,coach_id,study_id,chapter_id,status,started_at,updated_at")
        .eq("student_id", studentId)
        .eq("status", "active")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!active) return undefined;
      if (error) {
        console.error("Could not load the active live session.");
        return undefined;
      }
      if (!row) {
        return null;
      }
      if (
        Date.now() - Date.parse(row.updated_at) >= LIVE_SESSION_IDLE_MS ||
        !row.study_id
      ) {
        return null;
      }

      const [coachResult, studyResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name")
          .eq("id", row.coach_id)
          .eq("role", "coach")
          .maybeSingle(),
        supabase
          .from("studies")
          .select("title")
          .eq("id", row.study_id)
          .maybeSingle(),
      ]);
      if (!active) return undefined;
      if (studyResult.error || coachResult.error) {
        console.error("Could not load active live-session details.");
        return undefined;
      }
      if (!studyResult.data) {
        return null;
      }
      return {
        id: row.id,
        studyId: row.study_id,
        chapterId: row.chapter_id,
        coachId: row.coach_id,
        coachName: coachResult.data?.full_name?.trim() || "Your coach",
        studyTitle: studyResult.data.title,
        startedAt: row.started_at,
        updatedAt: row.updated_at,
      } satisfies StudentLiveSessionSummary;
    };

    const refresh = async (showEnded: boolean) => {
      const next = await loadActiveSession();
      if (!active) return;
      if (next === undefined) return;
      if (next) {
        const isNewSession = currentSession?.id !== next.id;
        currentSession = next;
        setSession(next);
        setEndedMessage(false);
        if (endedTimer !== null) {
          window.clearTimeout(endedTimer);
          endedTimer = null;
        }
        if (isNewSession && currentSession && document.hidden) {
          showBrowserNotification(next);
        }
      } else {
        const hadSession = currentSession !== null;
        currentSession = null;
        setSession(null);
        if (hadSession && showEnded) {
          setEndedMessage(true);
          if (endedTimer !== null) window.clearTimeout(endedTimer);
          endedTimer = window.setTimeout(() => setEndedMessage(false), 6000);
        }
      }
      return next;
    };

    const channel = supabase.channel(`student-live:${studentId}`, {
      config: { private: true },
    });
    channel.on("broadcast", { event: "session_started" }, () => {
      void refresh(false);
    });
    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "live_sessions",
        filter: `student_id=eq.${studentId}`,
      },
      (payload) => {
        const row = payload.new as { status?: unknown; updated_at?: unknown };
        void refresh(row.status === "ended");
      },
    );

    void supabase.realtime
      .setAuth()
      .then(() => {
        if (!active) return;
        channel.subscribe((status) => {
          if (status === "SUBSCRIBED") void refresh(false);
        });
      })
      .catch(() => console.error("Could not connect to live-session updates."));
    void refresh(false);

    const expiryTimer = window.setInterval(() => {
      if (
        currentSession &&
        Date.now() - Date.parse(currentSession.updatedAt) >= LIVE_SESSION_IDLE_MS
      ) {
        currentSession = null;
        setSession(null);
        setEndedMessage(true);
        endedTimer = window.setTimeout(() => setEndedMessage(false), 6000);
      }
    }, 60_000);

    return () => {
      active = false;
      window.clearTimeout(notificationPreferenceTimer);
      window.clearInterval(expiryTimer);
      if (endedTimer !== null) window.clearTimeout(endedTimer);
      void supabase.removeChannel(channel);
    };
  }, [studentId]);

  return { session, endedMessage, notificationsEnabled, enableNotifications };
}

function showBrowserNotification(session: StudentLiveSessionSummary) {
  if (
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "granted" &&
    window.localStorage.getItem(NOTIFICATION_PREFERENCE) === "enabled"
  ) {
    new Notification("Your coach started a live session", {
      body: `${session.coachName} · ${session.studyTitle}`,
    });
  }
}