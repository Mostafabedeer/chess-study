"use client";

import { DeleteStudyButton, StudyDetailsDialog } from "@/src/components/coach/studies/StudyDetailsDialog";
import ShareStudyDialog, {
  type ShareStudent,
} from "@/src/components/coach/studies/ShareStudyDialog";
import SessionStartDialog from "@/src/components/coach/SessionStartDialog";
import { Breadcrumbs, Pill } from "@/src/components/ui";
import type { CategoryRow } from "@/src/lib/data/studies";
import type { CoachLiveSessionSummary } from "@/src/lib/data/live-sessions";
import type { Tables } from "@/src/types/database.types";

type Study = Tables<"studies">;

export default function StudyEditorHeader({
  study,
  categories,
  students,
  assignedStudentIds,
  activeChapterId,
  chapterCount,
  demoMode,
  activeSession,
}: {
  study: Study;
  categories: CategoryRow[];
  students: ShareStudent[];
  assignedStudentIds: string[];
  activeChapterId: string | null;
  chapterCount: number;
  demoMode: boolean;
  activeSession: CoachLiveSessionSummary | null;
}) {
  const categoryName =
    study.kind === "lessons"
      ? "Live lessons"
      : categories.find((category) => category.id === study.category_id)?.name ??
        "Uncategorized";
  const categoryStyle = getCategoryStyle(categoryName);

  return (
    <header className="coach-study-header">
      <Breadcrumbs
        items={[
          { label: "Studies", href: "/studies" },
          { label: study.title },
        ]}
      />
      <div className="coach-study-overview">
        <div className="coach-study-overview__details">
          <h1>{study.title}</h1>
          <div className="coach-study-overview__meta">
            <Pill category={categoryStyle}>{categoryName}</Pill>
            <span>
              {chapterCount} {chapterCount === 1 ? "chapter" : "chapters"}
              <span aria-hidden="true"> · </span>
              {assignedStudentIds.length} {assignedStudentIds.length === 1 ? "student" : "students"}
            </span>
          </div>
        </div>
        <div className="coach-study-overview__actions">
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
            activeSession={activeSession}
          />
          {study.kind !== "lessons" && (
            <ShareStudyDialog
              studyId={study.id}
              studyTitle={study.title}
              students={students}
              assignedStudentIds={assignedStudentIds}
              demoMode={demoMode}
            />
          )}
        </div>
      </div>
    </header>
  );
}

function getCategoryStyle(name: string) {
  const variants = ["opening", "tactics", "endgame", "middlegame", "strategy"] as const;
  return variants.find((variant) => variant === name.toLowerCase());
}
