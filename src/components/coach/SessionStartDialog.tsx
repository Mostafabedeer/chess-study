"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Dialog from "@/src/components/ui/Dialog";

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
}: {
  studies: SessionStudyOption[];
  students?: SessionStudentOption[];
  fixedStudentId?: string;
  fixedStudentName?: string;
  triggerLabel: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedStudyId, setSelectedStudyId] = useState(studies[0]?.id ?? "");
  const [selectedStudentId, setSelectedStudentId] = useState("");

  function openDialog() {
    setSelectedStudyId(studies[0]?.id ?? "");
    setSelectedStudentId("");
    setOpen(true);
  }

  function startSession() {
    const study = studies.find((item) => item.id === selectedStudyId);
    if (!study) return;

    const params = new URLSearchParams();
    const studentId = fixedStudentId ?? selectedStudentId;
    if (studentId) params.set("student", studentId);
    if (study.chapterId) params.set("chapter", study.chapterId);
    const query = params.size > 0 ? `?${params.toString()}` : "";
    setOpen(false);
    router.push(`/session/${study.id}${query}`);
  }

  return (
    <>
      <button
        type="button"
        disabled={studies.length === 0}
        onClick={openDialog}
        title={studies.length === 0 ? "Create or assign a study first." : undefined}
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        {triggerLabel}
      </button>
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

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={secondaryButton}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={startSession}
              disabled={!selectedStudyId}
              className={primaryButton}
            >
              Start session
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

const controlClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none focus-visible:ring-2 focus-visible:ring-accent";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent";
