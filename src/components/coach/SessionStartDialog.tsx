"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import Dialog from "@/src/components/ui/Dialog";
import Button from "@/src/components/ui/Button";
import { startLiveSession } from "@/src/lib/data/live-session-actions";
import type { CoachLiveSessionSummary } from "@/src/lib/data/live-sessions";
import { broadcastLiveSessionStarted } from "@/src/lib/live/channel";
import { getLiveSessionHref } from "@/src/lib/live/routes";
import { hasStudentPresence } from "@/src/lib/live/student-presence";
import { createClient } from "@/supabase/client";
import { formatRelativeTime } from "@/src/lib/time";

export interface SessionStudyOption {
  id: string;
  title: string;
  chapterId?: string | null;
}

export interface SessionStudentOption {
  id: string;
  full_name: string | null;
  lastSessionAt?: string | null;
  assigned?: boolean;
}

type StudentPresenceStatus = "checking" | "online" | "offline" | "unavailable";

export default function SessionStartDialog({
  studies,
  students = [],
  fixedStudentId,
  fixedStudentName,
  triggerLabel,
  activeSession,
}: {
  studies: SessionStudyOption[];
  students?: SessionStudentOption[];
  fixedStudentId?: string;
  fixedStudentName?: string;
  triggerLabel: string;
  activeSession?: CoachLiveSessionSummary | null;
}) {
  const router = useRouter();
  const studentRadioGroupId = useId();
  const [open, setOpen] = useState(false);
  const [selectedStudyId, setSelectedStudyId] = useState(studies[0]?.id ?? "");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [presenceStatuses, setPresenceStatuses] = useState<
    Record<string, StudentPresenceStatus>
  >({});

  useEffect(() => {
    if (!open || students.length === 0) return;

    let active = true;
    const presenceStudents = fixedStudentId
      ? students.filter((student) => student.id === fixedStudentId)
      : students;
    const supabase = createClient();
    const setStatus = (id: string, status: StudentPresenceStatus) => {
      if (!active) return;
      setPresenceStatuses((current) =>
        current[id] === status ? current : { ...current, [id]: status },
      );
    };

    const channels = presenceStudents.map((student) => {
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
        presenceStudents.forEach((student) => setStatus(student.id, "unavailable"));
      });

    return () => {
      active = false;
      channels.forEach(({ channel }) => void supabase.removeChannel(channel));
    };
  }, [fixedStudentId, open, students]);

  function openDialog() {
    setSelectedStudyId(studies[0]?.id ?? "");
    setSelectedStudentId("");
    setPresenceStatuses(
      Object.fromEntries(students.map((student) => [student.id, "checking"])),
    );
    setOpen(true);
  }

  async function startSession() {
    const study = studies.find((item) => item.id === selectedStudyId);
    if (!study) return;

    const studentId = fixedStudentId ?? selectedStudentId;
    setBusy(true);
    setError("");
    try {
      if (studentId) {
        const result = await startLiveSession(
          study.id,
          studentId,
          study.chapterId ?? null,
        );
        if (result.error || !result.id) {
          setError(result.error ?? "Could not start the live session.");
          return;
        }
        try {
          await broadcastLiveSessionStarted(studentId, result.id);
        } catch {
          console.error("Could not notify the student about the live session.");
        }
        const params = new URLSearchParams({ student: studentId });
        if (study.chapterId) params.set("chapter", study.chapterId);
        params.set("live", result.id);
        setOpen(false);
        router.push(`/session/${study.id}?${params.toString()}`);
        return;
      }

      const params = new URLSearchParams();
      if (study.chapterId) params.set("chapter", study.chapterId);
      setOpen(false);
      router.push(`/session/${study.id}${params.size ? `?${params}` : ""}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start the session.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        size="44"
        disabled={!activeSession && studies.length === 0}
        onClick={() => {
          if (activeSession) {
            router.push(getLiveSessionHref(activeSession));
          } else {
            openDialog();
          }
        }}
        title={
          activeSession
            ? `Resume session with ${activeSession.studentName}`
            : studies.length === 0
              ? "Create or assign a study first."
              : undefined
        }
      >
        {activeSession
          ? `Resume session with ${activeSession.studentName}`
          : triggerLabel}
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Start a session"
        className="w-[min(94vw,560px)]"
      >
        <div className="flex flex-col gap-4">
          {studies.length > 1 ? (
            <label className="flex flex-col gap-2 text-sm text-text-soft">
              Study
              <select
                value={selectedStudyId}
                onChange={(event) => setSelectedStudyId(event.target.value)}
                className={controlClass}
              >
                {studies.map((study) => (
                  <option key={study.id} value={study.id}>
                    {study.title}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="text-sm text-text-soft">
              {studies[0]?.title}
            </p>
          )}

          {fixedStudentId ? (
            <div className="flex min-h-16 items-center gap-3 rounded-xl border border-border bg-background px-3 py-2 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-text">
                  {fixedStudentName || "Student"}
                </span>
                <span className="block text-xs text-text-muted">
                  {getLastSessionLabel(
                    students.find((student) => student.id === fixedStudentId)
                      ?.lastSessionAt,
                  )}
                </span>
              </span>
              <StudentPresenceLabel
                status={presenceStatuses[fixedStudentId] ?? "checking"}
              />
            </div>
          ) : (
            <fieldset className="flex min-h-0 flex-col gap-2">
              <legend className="mb-1 text-sm font-medium text-text-soft">
                Select a student
              </legend>
              <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
                <label
                  className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-colors hover:bg-panel-2 ${
                    selectedStudentId === ""
                      ? "border-accent bg-panel"
                      : "border-border bg-background"
                  }`}
                >
                  <input
                    type="radio"
                    name={`start-session-student-${studentRadioGroupId}`}
                    value=""
                    checked={selectedStudentId === ""}
                    onChange={() => setSelectedStudentId("")}
                    className="peer sr-only"
                  />
                  <RadioIndicator selected={selectedStudentId === ""} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-text">Private session</span>
                    <span className="block text-xs text-text-muted">
                      Work through the study without a student
                    </span>
                  </span>
                </label>
                {students.map((student) => {
                  const assigned = student.assigned !== false;
                  const selected = selectedStudentId === student.id;
                  return (
                    <label
                      key={student.id}
                      className={`flex min-h-16 items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-colors ${
                        assigned ? "cursor-pointer hover:bg-panel-2" : "cursor-not-allowed opacity-60"
                      } ${
                        selected
                          ? "border-accent bg-panel"
                          : "border-border bg-background"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`start-session-student-${studentRadioGroupId}`}
                        value={student.id}
                        checked={selected}
                        disabled={!assigned}
                        onChange={() => setSelectedStudentId(student.id)}
                        className="peer sr-only"
                      />
                      <RadioIndicator selected={selected} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-text">
                          {student.full_name?.trim() || "Student"}
                        </span>
                        <span className="block text-xs text-text-muted">
                          {getLastSessionLabel(student.lastSessionAt)}
                          {!assigned && " · Not assigned to this study"}
                        </span>
                      </span>
                      <StudentPresenceLabel
                        status={presenceStatuses[student.id] ?? "checking"}
                      />
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {error && (
            <p role="alert" className="text-sm text-text">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" size="44" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="44"
              onClick={() => void startSession()}
              disabled={!selectedStudyId || busy}
            >
              {busy ? "Starting…" : "Start session"}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

const controlClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none focus-visible:ring-2 focus-visible:ring-accent";

function getLastSessionLabel(lastSessionAt?: string | null) {
  return lastSessionAt
    ? `Last session ${formatRelativeTime(lastSessionAt)}`
    : "No session yet";
}

function RadioIndicator({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
        selected
          ? "border-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
          : "border-text-muted"
      }`}
    >
      <span
        className={`size-2.5 rounded-full bg-accent transition-opacity ${
          selected ? "opacity-100" : "opacity-0"
        }`}
      />
    </span>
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
