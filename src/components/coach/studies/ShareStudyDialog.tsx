"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Dialog from "@/src/components/ui/Dialog";
import { updateStudyAssignmentsAction } from "@/src/lib/data/student-actions";

export interface ShareStudent {
  id: string;
  full_name: string | null;
}

export default function ShareStudyDialog({
  studyId,
  studyTitle,
  students,
  assignedStudentIds,
  demoMode,
}: {
  studyId: string;
  studyTitle: string;
  students: ShareStudent[];
  assignedStudentIds: string[];
  demoMode: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(assignedStudentIds);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const visibleStudents = students.filter((student) =>
    (student.full_name ?? "").toLowerCase().includes(search.toLowerCase()),
  );
  const selectedSet = new Set(selectedIds);
  const allSelected =
    students.length > 0 && selectedIds.length === students.length;

  function openDialog() {
    setSelectedIds(assignedStudentIds);
    setSearch("");
    setError("");
    setOpen(true);
  }

  function toggleStudent(studentId: string) {
    setSelectedIds((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId],
    );
  }

  function save() {
    setError("");
    startTransition(async () => {
      const result = await updateStudyAssignmentsAction(studyId, selectedIds);
      if (result.error) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="inline-flex min-h-11 items-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
      >
        Share with students
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Share study"
        className="w-[min(94vw,720px)]"
      >
        <p className="mb-5 text-text-muted">
          {studyTitle}. Chosen students can view it.
        </p>
        {error && <InlineError>{error}</InlineError>}
        <label className="mb-4 flex flex-col gap-2 text-sm text-text-soft">
          Search students
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search students"
            className={inputClass}
          />
        </label>
        <label className="mb-3 flex min-h-11 items-center gap-3 px-2 text-text-soft">
          <input
            type="checkbox"
            checked={allSelected}
            disabled={students.length === 0 || (demoMode && allSelected)}
            onChange={(event) =>
              setSelectedIds(
                event.target.checked ? students.map((student) => student.id) : [],
              )
            }
            className="h-5 w-5 accent-accent"
          />
          Select all students
        </label>
        <ul className="flex max-h-[42vh] flex-col gap-2 overflow-y-auto">
          {visibleStudents.map((student) => {
            const checked = selectedSet.has(student.id);
            return (
              <li key={student.id}>
                <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 text-text hover:bg-panel-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={demoMode && checked}
                    onChange={() => toggleStudent(student.id)}
                    className="h-5 w-5 accent-accent"
                  />
                  {student.full_name || "Student"}
                </label>
              </li>
            );
          })}
          {visibleStudents.length === 0 && (
            <li className="rounded-lg border border-border bg-background p-4 text-sm text-text-muted">
              {students.length === 0
                ? "Invite a student before sharing a study."
                : "No students match that search."}
            </li>
          )}
        </ul>
        <label className="mt-4 flex min-h-11 items-center gap-3 px-2 text-text-muted">
          <input
            type="checkbox"
            disabled
            className="h-5 w-5 accent-accent"
          />
          Notify students by email
        </label>
        <p className="mt-1 text-sm text-text-muted">
          Email is not configured, copy the link and send it yourself.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={secondaryButton}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={save}
            className={primaryButton}
          >
            {pending
              ? "Saving..."
              : `Share with ${selectedIds.length} ${selectedIds.length === 1 ? "student" : "students"}`}
          </button>
        </div>
      </Dialog>
    </>
  );
}

function InlineError({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="mb-4 rounded-lg border border-error-border bg-error-bg px-3 py-2 text-sm text-text"
    >
      {children}
    </p>
  );
}

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-4 text-text outline-none placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-accent";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent";
