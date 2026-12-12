"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Dialog from "@/src/components/ui/Dialog";
import Button from "@/src/components/ui/Button";
import { startLiveSession } from "@/src/lib/data/live-session-actions";
import type { CoachLiveSessionSummary } from "@/src/lib/data/live-sessions";
import { broadcastLiveSessionStarted } from "@/src/lib/live/channel";
import { getLiveSessionHref } from "@/src/lib/live/routes";

export interface SessionStudyOption {
  id: string;
  title: string;
  chapterId?: string | null;
}

export interface SessionStudentOption {
  id: string;
  full_name: string | null;
}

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
  const [open, setOpen] = useState(false);
  const [selectedStudyId, setSelectedStudyId] = useState(studies[0]?.id ?? "");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function openDialog() {
    setSelectedStudyId(studies[0]?.id ?? "");
    setSelectedStudentId("");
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
            <p className="text-sm text-text-muted">
              Session with {fixedStudentName || "Student"}
            </p>
          ) : (
            <label className="flex flex-col gap-2 text-sm text-text-soft">
              Student
              <select
                value={selectedStudentId}
                onChange={(event) => setSelectedStudentId(event.target.value)}
                className={controlClass}
              >
                <option value="">No student</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.full_name || "Student"}
                  </option>
                ))}
              </select>
            </label>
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
