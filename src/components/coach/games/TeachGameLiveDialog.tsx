"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Button, { ButtonLink } from "@/src/components/ui/Button";
import Dialog from "@/src/components/ui/Dialog";
import { InlineError } from "@/src/components/coach/studies/StudiesDialogs";
import { createClient } from "@/supabase/client";
import type { CoachLiveSessionSummary } from "@/src/lib/data/live-sessions";
import type { TeachLiveStudent } from "@/src/lib/data/games";
import { startLiveFromGame } from "@/src/lib/data/live-session-actions";
import { broadcastLiveSessionStarted } from "@/src/lib/live/channel";
import { getLiveSessionHref } from "@/src/lib/live/routes";
import { hasStudentPresence } from "@/src/lib/live/student-presence";
import { formatRelativeTime } from "@/src/lib/time";

type StudentPresenceStatus = "checking" | "online" | "offline" | "unavailable";

export interface TeachLiveGame {
  id: string;
  white: string | null;
  black: string | null;
  opening: string | null;
  eco: string | null;
  date: string | null;
}

export default function TeachGameLiveDialog({
  game,
  students,
  activeSession,
}: {
  game: TeachLiveGame;
  students: TeachLiveStudent[];
  activeSession: CoachLiveSessionSummary | null;
}) {
  const router = useRouter();
  const checkboxId = useId();
  const studentRadioGroupId = useId();
  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [keepInLessons, setKeepInLessons] = useState(true);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [presenceStatuses, setPresenceStatuses] = useState<
    Record<string, StudentPresenceStatus>
  >({});

  useEffect(() => {
    if (!open || students.length === 0) return;

    let active = true;
    const supabase = createClient();
    const setStatus = (id: string, status: StudentPresenceStatus) => {
      if (!active) return;
      setPresenceStatuses((current) =>
        current[id] === status ? current : { ...current, [id]: status },
      );
    };

    const channels = students.map((student) => {
      const channel = supabase.channel(`student-presence:${student.id}`, {
        config: { private: true, presence: { key: `coach-${student.id}` } },
      });
      const refreshPresence = () => {
        setStatus(
          student.id,
          hasStudentPresence(channel.presenceState()) ? "online" : "offline",
        );
      };
      channel.on("presence", { event: "sync" }, refreshPresence);
      return { channel, studentId: student.id, refreshPresence };
    });

    void supabase.realtime
      .setAuth()
      .then(() => {
        if (!active) return;
        channels.forEach(({ channel, studentId, refreshPresence }) => {
          channel.subscribe((status) => {
            if (status === "SUBSCRIBED") {
              refreshPresence();
            } else if (
              status === "CHANNEL_ERROR" ||
              status === "TIMED_OUT" ||
              status === "CLOSED"
            ) {
              setStatus(studentId, "unavailable");
            }
          });
        });
      })
      .catch(() => {
        students.forEach((student) => setStatus(student.id, "unavailable"));
      });

    return () => {
      active = false;
      channels.forEach(({ channel }) => void supabase.removeChannel(channel));
    };
  }, [open, students]);

  function changeOpen(nextOpen: boolean) {
    if (nextOpen) {
      setPresenceStatuses(
        Object.fromEntries(students.map((student) => [student.id, "checking"])),
      );
    }
    setOpen(nextOpen);
  }

  function start() {
    setError("");
    startTransition(async () => {
      try {
        const result = await startLiveFromGame(game.id, studentId, keepInLessons);
        if (result.error || !result.url) {
          setError(result.error ?? "Could not start the live session.");
          return;
        }
        if (result.sessionId) {
          try {
            await broadcastLiveSessionStarted(studentId, result.sessionId);
          } catch {
            console.error("Could not notify the student about the live session.");
          }
        }
        setOpen(false);
        router.push(result.url);
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not start the live session.",
        );
      }
    });
  }

  const gameTitle = `${game.white || "Unknown"} vs ${game.black || "Unknown"}`;
  const selectedStudentIsOnline = presenceStatuses[studentId] === "online";
  const opening = game.opening
    ? `${game.opening}${game.eco ? ` (${game.eco})` : ""}`
    : game.eco || "Opening not listed";

  return (
    <>
      <Button variant="primary" size="44" onClick={() => changeOpen(true)}>
        Teach live
      </Button>
      <Dialog
        open={open}
        onOpenChange={changeOpen}
        title="Teach this game live"
        className="w-[min(94vw,680px)]"
      >
        <div className="flex flex-col gap-5">
          <div className="rounded-xl border border-border bg-panel-2 p-4">
            <p className="font-semibold text-text">{gameTitle}</p>
            <p className="mt-1 text-sm text-text-muted">
              {[opening, game.date].filter(Boolean).join(" · ")}
            </p>
          </div>

          {activeSession && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-panel p-4">
              <p className="text-sm text-text-soft">
                You already have a live session with {activeSession.studentName}.
              </p>
              <ButtonLink
                href={getLiveSessionHref(activeSession)}
                variant="secondary"
                size="44"
              >
                Resume session
              </ButtonLink>
            </div>
          )}

          {students.length > 0 ? (
            <fieldset className="flex min-h-0 flex-col gap-2">
              <legend className="mb-2 text-sm font-medium text-text-soft">
                Select a student
              </legend>
              <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
                {students.map((student) => (
                  <label
                    key={student.id}
                    className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-colors hover:bg-panel-2 ${
                      studentId === student.id
                        ? "border-accent bg-panel"
                        : "border-border bg-background"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`teach-live-student-${studentRadioGroupId}`}
                      value={student.id}
                      checked={studentId === student.id}
                      onChange={() => setStudentId(student.id)}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        studentId === student.id
                          ? "border-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
                          : "border-text-muted"
                      }`}
                    >
                      <span
                        className={`size-2.5 rounded-full bg-accent transition-opacity ${
                          studentId === student.id ? "opacity-100" : "opacity-0"
                        }`}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-text">
                        {student.full_name?.trim() || "Student"}
                      </span>
                      <span className="block text-xs text-text-muted">
                        {student.lastSessionAt
                          ? `Last session ${formatRelativeTime(student.lastSessionAt)}`
                          : "No session yet"}
                      </span>
                    </span>
                    <StudentPresenceLabel
                      status={presenceStatuses[student.id] ?? "checking"}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <p className="text-sm text-text-muted">
              Add a student before starting a live lesson.
            </p>
          )}

          <label
            htmlFor={checkboxId}
            className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-text-soft"
          >
            <input
              id={checkboxId}
              type="checkbox"
              checked={keepInLessons}
              onChange={(event) => setKeepInLessons(event.currentTarget.checked)}
              className="accent-accent"
            />
            Keep this game in the student&apos;s Lessons after the session
          </label>

          {error && <InlineError>{error}</InlineError>}

          {studentId && !selectedStudentIsOnline && (
            <p className="text-right text-xs text-text-muted">
              The selected student must be online to start a live session.
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3 pt-1">
            <Button
              variant="secondary"
              size="44"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="44"
              onClick={start}
              disabled={!studentId || pending || !selectedStudentIsOnline}
            >
              {pending
                ? "Starting…"
                : activeSession
                  ? "End it and start this one"
                  : "Start live session"}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

function StudentPresenceLabel({ status }: { status: StudentPresenceStatus }) {
  const label = {
    checking: "Checking…",
    online: "Online now",
    offline: "Offline",
    unavailable: "Status unavailable",
  }[status];

  return (
    <span
      className={`flex shrink-0 items-center gap-1.5 text-xs ${
        status === "online" ? "text-accent" : "text-text-muted"
      }`}
    >
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${
          status === "online" ? "bg-accent" : "bg-text-muted"
        }`}
      />
      {label}
    </span>
  );
}