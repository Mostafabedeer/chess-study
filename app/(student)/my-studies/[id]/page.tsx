import Link from "next/link";
import PgnViewer from "@/src/components/board/PgnViewer";
import StudentChapterNavigation from "@/src/components/student/StudentChapterNavigation";
import {
  getStudentStudyData,
} from "@/src/lib/data/students";
import { isUuid } from "@/src/lib/data/studies";

export const instant = false;

export default async function StudentStudyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ chapter?: string | string[] }>;
}) {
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
              <PgnViewer
                key={activeChapter.id}
                pgn={activeChapter.pgn}
                orientation={
                  activeChapter.orientation === "black" ? "black" : "white"
                }
              />
            </div>
            <section className="mt-5 px-4 lg:px-0">
              <div className="flex flex-col gap-2 rounded-xl border border-border bg-panel p-4 sm:flex-row">
                <label className="sr-only" htmlFor="ask-coach">
                  Ask your coach about this move
                </label>
                <input
                  id="ask-coach"
                  disabled
                  placeholder="Ask your coach about this move"
                  className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-4 text-text-muted"
                />
                <button
                  type="button"
                  disabled
                  title="Coming soon"
                  className="min-h-11 rounded-lg bg-panel-2 px-5 text-text-soft disabled:cursor-not-allowed disabled:opacity-70"
                >
                  Coming soon
                </button>
              </div>
            </section>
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

function StudyNotFound() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-[28px] font-semibold">Study not found</h1>
    </main>
  );
}
