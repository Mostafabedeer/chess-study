import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import StudentChapterNavigation from "@/src/components/student/StudentChapterNavigation";
import StudentStudyViewer from "@/src/components/student/StudentStudyViewer";
import {
  getStudentStudyData,
} from "@/src/lib/data/students";
import { getStudentChapterComments } from "@/src/lib/data/comments";
import { isUuid } from "@/src/lib/data/studies";

export const instant = false;

export default function StudentStudyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ chapter?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<StudentStudyFallback />}>
      <StudentStudyContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function StudentStudyContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ chapter?: string | string[] }>;
}) {
  await io();
  const [{ id }, search] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) return <StudyNotFound />;

  const data = await getStudentStudyData(id);
  if (!data) return <StudyNotFound />;

  const requestedChapter = Array.isArray(search.chapter)
    ? search.chapter[0]
    : search.chapter;
  const activeChapter =
    data.chapters.find((chapter) => chapter.id === requestedChapter) ??
    data.chapters[0] ??
    null;
  const commentData = activeChapter
    ? await getStudentChapterComments(activeChapter.id)
    : { studentId: data.studentId, comments: [] };

  return (
    <div className="student-study-layout">
      <aside className="student-study-chapters border-r border-border p-5">
        <Link
          href="/my-studies"
          className="inline-flex min-h-11 items-center text-sm text-text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-accent"
        >
          &lt; My studies
        </Link>
        <h1 className="mt-4 text-xl font-semibold">{data.study.title}</h1>
        <h2 className="mt-6 text-xs font-semibold uppercase tracking-wider text-text-muted">
          Chapters
        </h2>
        <nav aria-label="Study chapters" className="mt-2 flex flex-col gap-1">
          {data.chapters.map((chapter, index) => (
            <Link
              key={chapter.id}
              href={`/my-studies/${id}?chapter=${chapter.id}`}
              aria-current={chapter.id === activeChapter?.id ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-lg px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                chapter.id === activeChapter?.id
                  ? "bg-panel-2 text-text"
                  : "text-text-soft hover:bg-panel"
              }`}
            >
              {index + 1}. {chapter.title}
            </Link>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 py-5 lg:px-5">
        <header className="mb-4 px-4 lg:px-0">
          <p className="text-sm text-text-muted">{data.study.title}</p>
          <h1 className="mt-1 text-xl font-semibold">
            {activeChapter?.title ?? "No chapters yet"}
          </h1>
        </header>
        {activeChapter ? (
          <>
            <StudentChapterNavigation
              studyId={id}
              chapters={data.chapters}
              activeChapterId={activeChapter.id}
            />
            <div className="student-study-viewer px-4 lg:px-0">
              <StudentStudyViewer
                key={activeChapter.id}
                chapterId={activeChapter.id}
                studentId={data.studentId}
                pgn={activeChapter.pgn}
                orientation={
                  activeChapter.orientation === "black" ? "black" : "white"
                }
                comments={commentData.comments}
              />
            </div>
          </>
        ) : (
          <p className="mx-4 rounded-xl border border-border bg-panel p-5 text-text-muted lg:mx-0">
            This study does not have any chapters yet.
          </p>
        )}
      </main>
    </div>
  );
}

function StudentStudyFallback() {
  return (
    <div className="student-study-layout" aria-busy="true">
      <aside className="student-study-chapters border-r border-border p-5">
        <div className="h-4 w-24 rounded bg-panel-2" />
        <div className="mt-5 h-6 w-40 rounded bg-panel-2" />
        <div className="mt-8 h-3 w-20 rounded bg-panel-2" />
        <div className="mt-4 h-11 rounded-lg bg-panel-2" />
        <div className="mt-2 h-11 rounded-lg bg-panel-2" />
      </aside>
      <main className="min-w-0 py-5 lg:px-5">
        <header className="mb-4 px-4 lg:px-0">
          <p className="text-sm text-text-muted">Loading study</p>
          <div className="mt-2 h-6 w-64 rounded bg-panel-2" />
        </header>
        <div className="student-study-viewer px-4 lg:px-0">
          <div className="aspect-square w-full rounded-xl border border-border bg-panel" />
        </div>
        <div className="mx-4 mt-4 flex gap-3 lg:mx-0">
          <div className="h-12 flex-1 rounded-lg bg-panel-2" />
          <div className="h-12 flex-1 rounded-lg bg-panel-2" />
        </div>
        <div className="mx-4 mt-4 h-24 rounded-xl border border-border bg-panel lg:mx-0" />
      </main>
    </div>
  );
}

function StudyNotFound() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-[28px] font-semibold">Study not found</h1>
    </main>
  );
}
