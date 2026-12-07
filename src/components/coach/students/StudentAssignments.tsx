"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setStudentStudyAssignmentAction } from "@/src/lib/data/student-actions";
import type { CoachStudyAssignment } from "@/src/lib/data/students";
import { formatRelativeTime } from "@/src/lib/time";

export default function StudentAssignments({
  studentId,
  studies,
  demoMode,
}: {
  studentId: string;
  studies: CoachStudyAssignment[];
  demoMode: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      {studies.map((study) => (
        <AssignmentRow
          key={study.id}
          studentId={studentId}
          study={study}
          demoMode={demoMode}
        />
      ))}
      {studies.length === 0 && (
        <p className="rounded-xl border border-border bg-panel px-5 py-6 text-text-muted">
          Create a study before assigning it to this student.
        </p>
      )}
    </div>
  );
}

function AssignmentRow({
  studentId,
  study,
  demoMode,
}: {
  studentId: string;
  study: CoachStudyAssignment;
  demoMode: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const cannotUnassign = demoMode && study.assigned;

  function toggle() {
    setError("");
    startTransition(async () => {
      const result = await setStudentStudyAssignmentAction(
        study.id,
        studentId,
        !study.assigned,
      );
      if (result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <article className="rounded-xl border border-border bg-panel p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-text">{study.title}</h3>
          <p className="mt-1 text-sm text-text-muted">
            {study.categoryName ?? "Uncategorized"}
            {study.assigned
              ? study.lastViewedAt
                ? ` · last viewed ${formatRelativeTime(study.lastViewedAt)}`
                : " · not opened yet"
              : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={toggle}
          disabled={pending || cannotUnassign}
          title={
            cannotUnassign
              ? "Assignments cannot be removed in demo mode."
              : undefined
          }
          className={`inline-flex min-h-11 items-center justify-center rounded-full border px-5 outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60 ${
            study.assigned
              ? "border-accent bg-accent font-semibold text-accent-text"
              : "border-border bg-panel-2 text-text hover:bg-border"
          }`}
        >
          {pending ? "Saving..." : study.assigned ? "Assigned" : "Assign"}
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-error-border bg-error-bg px-3 py-2 text-sm text-text"
        >
          {error}
        </p>
      )}
    </article>
  );
}
