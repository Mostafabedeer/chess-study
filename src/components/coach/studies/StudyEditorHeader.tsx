"use client";

import Link from "next/link";
import { DeleteStudyButton, StudyDetailsDialog } from "@/src/components/coach/studies/StudyDetailsDialog";
import ShareStudyDialog, {
  type ShareStudent,
} from "@/src/components/coach/studies/ShareStudyDialog";
import SessionStartDialog from "@/src/components/coach/SessionStartDialog";
import type { CategoryRow } from "@/src/lib/data/studies";
import type { Tables } from "@/src/types/database.types";

type Study = Tables<"studies">;

export default function StudyEditorHeader({
  study,
  categories,
  students,
  assignedStudentIds,
  activeChapterId,
  demoMode,
}: {
  study: Study;
  categories: CategoryRow[];
  students: ShareStudent[];
  assignedStudentIds: string[];
  activeChapterId: string | null;
  demoMode: boolean;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <Link
          href="/studies"
          className="shrink-0 text-text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-accent"
        >
          Studies
        </Link>
        <span aria-hidden="true" className="text-text-muted">/</span>
        <span className="truncate font-medium text-text">{study.title}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StudyDetailsDialog study={study} categories={categories} />
        {!demoMode && (
          <DeleteStudyButton studyId={study.id} demoMode={demoMode} />
        )}
        <SessionStartDialog
          studies={
            activeChapterId
              ? [{ id: study.id, title: study.title, chapterId: activeChapterId }]
              : []
          }
          students={students.filter((student) =>
            assignedStudentIds.includes(student.id),
          )}
          triggerLabel="Session mode"
        />
        <ShareStudyDialog
          studyId={study.id}
          studyTitle={study.title}
          students={students}
          assignedStudentIds={assignedStudentIds}
          demoMode={demoMode}
        />
      </div>
    </header>
  );
}
