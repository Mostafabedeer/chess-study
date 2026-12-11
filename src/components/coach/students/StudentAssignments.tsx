"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Button from "@/src/components/ui/Button";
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
    <div className="coach-student-assignments">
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
    <article className="coach-assignment-row">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-text">{study.title}</h3>
          <p className="mt-1 text-sm text-text-muted">
            {study.categoryName ?? "Uncategorized"}
            {study.assigned
              ? study.lastViewedAt
                ? ` · last viewed ${formatRelativeTime(study.lastViewedAt)}`
                : " · not opened yet"
              : " · not assigned"}
          </p>
        </div>
        <Button
          type="button"
          variant={study.assigned ? "primary" : "secondary"}
          size="44"
          onClick={toggle}
          disabled={pending || cannotUnassign}
          title={
            cannotUnassign
              ? "Assignments cannot be removed in demo mode."
              : undefined
          }
          className="coach-assignment-toggle"
        >
          {pending ? "Saving..." : study.assigned ? "Assigned" : "Assign"}
        </Button>
      </div>
      {error && (
        <p
          role="alert"
          className="coach-assignment-error"
        >
          {error}
        </p>
      )}
    </article>
  );
}
