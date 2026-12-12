import Link from "next/link";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PgnEditor from "@/src/components/coach/studies/PgnEditor";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import type { PgnPositionReference } from "@/src/lib/chess/pgn";
import { getStudyChapterData, isUuid } from "@/src/lib/data/studies";
import { getCoachActiveLiveSession } from "@/src/lib/data/live-sessions";

export const instant = false;

export default function StudyEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    chapter?: string | string[];
    ply?: string | string[];
    san?: string | string[];
    fen?: string | string[];
  }>;
}) {
  return (
    <Suspense fallback={<StudyEditorFallback />}>
      <StudyEditorContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function StudyEditorContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    chapter?: string | string[];
    ply?: string | string[];
    san?: string | string[];
    fen?: string | string[];
  }>;
}) {
  await io();
  const [{ id }, search] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();

  const [data, activeSession] = await Promise.all([
    getStudyChapterData(id),
    getCoachActiveLiveSession(),
  ]);
  if (!data) notFound();

  const requestedChapter = Array.isArray(search.chapter)
    ? search.chapter[0]
    : search.chapter;
  const activeChapter =
    data.chapters.find((chapter) => chapter.id === requestedChapter) ??
    data.chapters[0] ??
    null;
  const activeChapterIndex = activeChapter
    ? data.chapters.findIndex((chapter) => chapter.id === activeChapter.id)
    : -1;
  const plyValue = Array.isArray(search.ply) ? search.ply[0] : search.ply;
  const san = Array.isArray(search.san) ? search.san[0] : search.san;
  const fen = Array.isArray(search.fen) ? search.fen[0] : search.fen;
  const ply = Number(plyValue);
  const initialPosition: PgnPositionReference | null =
    plyValue && Number.isSafeInteger(ply) && ply > 0 && san && fen
      ? { ply, san, fen }
      : null;
  return (
    <main className="study-editor-page mx-auto max-w-[1600px] p-4 sm:p-6">
      {activeChapter ? (
        <>
          <Breadcrumbs
            className="board-page-breadcrumbs"
            items={[
              { label: "Studies", href: "/studies" },
              { label: data.study.title, href: `/studies/${data.study.id}` },
              { label: `Chapter ${activeChapterIndex + 1}` },
            ]}
          />
          <PgnEditor
            studyId={data.study.id}
            studyTitle={data.study.title}
            chapter={activeChapter}
            chapters={data.chapters}
            sessionStudents={data.students.filter((student) =>
              data.assignedStudentIds.includes(student.id),
            )}
            activeSession={activeSession}
            initialPosition={initialPosition}
          />
        </>
      ) : (
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-border bg-panel px-5 py-12 text-center">
          <h1 className="text-xl font-semibold">No chapters yet</h1>
          <p className="mt-2 max-w-md text-sm text-text-muted">
            Add a chapter or import one or more PGN games from the chapter page.
          </p>
          <Link
            href={`/studies/${data.study.id}`}
            className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent"
          >
            Manage chapters
          </Link>
        </div>
      )}
    </main>
  );
}

function StudyEditorFallback() {
  return (
    <main
      className="study-editor-page mx-auto max-w-[1600px] p-4 sm:p-6"
      aria-busy="true"
    >
      <p role="status" className="text-sm text-text-muted">
        Loading chapter...
      </p>
    </main>
  );
}
