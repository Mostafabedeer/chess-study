"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/src/components/ui";
import type { StudentLiveSessionSummary } from "@/src/lib/live/types";

export default function StudentLiveBanner({
  session,
  endedMessage,
  notificationsEnabled,
  notificationMessage,
  onEnableNotifications,
}: {
  session: StudentLiveSessionSummary | null;
  endedMessage: boolean;
  notificationsEnabled: boolean;
  notificationMessage: string;
  onEnableNotifications: () => void;
}) {
  const [now, setNow] = useState(0);

  useEffect(() => {
    const initialUpdate = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(timer);
    };
  }, []);

  if (!session && !endedMessage) return null;

  return (
    <section className="student-live-banner" aria-live="polite">
      {session ? (
        <>
          <span className="student-live-banner__dot" aria-hidden="true" />
          <div className="student-live-banner__message">
            <p className="font-semibold text-text">Your coach started a live session</p>
            <p className="text-sm text-text-2">
              {session.coachName} · {session.studyTitle} · started{" "}
              {formatStartedAt(session.startedAt, now)}
            </p>
            {notificationMessage && (
              <p className="text-sm text-text-muted" role="status">
                {notificationMessage}
              </p>
            )}
          </div>
          <ButtonLink href={`/live/${session.id}`} size="44">
            Join session
          </ButtonLink>
          <button
            type="button"
            className="student-live-banner__notify"
            onClick={onEnableNotifications}
          >
            {notificationsEnabled ? "Notifications on" : "Notify me"}
          </button>
        </>
      ) : (
        <p className="font-semibold text-text">Session ended</p>
      )}
    </section>
  );
}

function formatStartedAt(startedAt: string, now: number): string {
  const elapsedMinutes = Math.max(
    0,
    Math.floor((now - Date.parse(startedAt)) / 60_000),
  );
  if (elapsedMinutes < 1) return "just now";
  if (elapsedMinutes === 1) return "1 minute ago";
  if (elapsedMinutes < 60) return `${elapsedMinutes} minutes ago`;
  const hours = Math.floor(elapsedMinutes / 60);
  return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
}