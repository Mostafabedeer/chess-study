import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ChapterManager from "@/src/components/coach/studies/ChapterManager";
import StudyEditorHeader from "@/src/components/coach/studies/StudyEditorHeader";
import { getStudyEditorData, isUuid } from "@/src/lib/data/studies";
import { getMainLineMoveCount, parsePgn } from "@/src/lib/chess/pgn";
import { formatRelativeTime } from "@/src/lib/time";
import { getCoachActiveLiveSession } from "@/src/lib/data/live-sessions";
import {
  parsePositionFen,
  validatePosition,
} from "@/src/lib/chess/position";

export const instant = false;

export default function StudyChaptersPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<StudyManagementFallback />}>
      <StudyChaptersContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function StudyChaptersContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await io();
  const [{ id }, search] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const requestedFen = firstParam(search.fen);
  const parsedFen = requestedFen ? parsePositionFen(requestedFen) : null;
  const initialChapterFen = parsedFen?.ok && validatePosition(parsedFen.position).length === 0
    ? requestedFen
    : "";
  const requestedOrientation = firstParam(search.orientation);
  const initialChapterOrientation = requestedOrientation === "black" ? "black" : "white";
  const openAddChapter = firstParam(search.addChapter) === "1";

  const [data, activeSession] = await Promise.all([
    getStudyEditorData(id),
    getCoachActiveLiveSession(),
  ]);
  if (!data) notFound();
  const chapters = data.chapters.map((chapter) => {
    const parsed = parsePgn(chapter.pgn);
    return {
      ...chapter,
      moveCount: parsed.ok ? getMainLineMoveCount(parsed.tree) : null,
      lastEdited: formatRelativeTime(chapter.updated_at),
    };
  });

  return (
    <main className="coach-study-management">
      <StudyEditorHeader
        study={data.study}
        categories={data.categories}
        students={data.students}
        assignedStudentIds={data.assignedStudentIds}
        activeChapterId={data.chapters[0]?.id ?? null}
        chapterCount={data.chapters.length}
        demoMode={process.env.NEXT_PUBLIC_DEMO_MODE === "true"}
        activeSession={activeSession}
      />
      <ChapterManager
        studyId={data.study.id}
        chapters={chapters}
        activeChapterId={null}
        demoMode={process.env.NEXT_PUBLIC_DEMO_MODE === "true"}
        studies={data.studyOptions}
        initialChapterFen={initialChapterFen}
        initialChapterOrientation={initialChapterOrientation}
        openAddChapter={openAddChapter}
      />
    </main>
  );
}

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function StudyManagementFallback() {
  return (
    <main className="w-full" aria-busy="true">
      <header className="flex min-h-[72px] items-center justify-between gap-4 border-b border-border px-4 py-4 sm:px-6">
        <div className="h-4 w-56 rounded bg-panel-2" />
        <div className="h-11 w-96 max-w-full rounded-lg bg-panel-2" />
      </header>
      <section className="p-4">
        <div className="h-3 w-24 rounded bg-panel-2" />
        <div className="mt-3 h-11 rounded-lg bg-panel-2" />
        <div className="mt-4 h-11 rounded-lg bg-panel-2" />
        <div className="mt-2 h-11 rounded-lg bg-panel-2" />
      </section>
    </main>
  );
}
