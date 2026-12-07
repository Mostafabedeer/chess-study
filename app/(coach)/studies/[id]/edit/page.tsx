import { notFound } from "next/navigation";
import ChapterManager from "@/src/components/coach/studies/ChapterManager";
import PgnEditor from "@/src/components/coach/studies/PgnEditor";
import StudyEditorHeader from "@/src/components/coach/studies/StudyEditorHeader";
import { AddChapterDialog, ImportPgnDialog } from "@/src/components/coach/studies/ChapterDialogs";
import type { PgnPositionReference } from "@/src/lib/chess/pgn";
import { getStudyEditorData, isUuid } from "@/src/lib/data/studies";

export const instant = false;

export default async function StudyEditorPage({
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
  const [{ id }, search] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();

  const data = await getStudyEditorData(id);
  if (!data) notFound();

  const requestedChapter = Array.isArray(search.chapter)
    ? search.chapter[0]
    : search.chapter;
  const activeChapter =
    data.chapters.find((chapter) => chapter.id === requestedChapter) ??
    data.chapters[0] ??
    null;
  const plyValue = Array.isArray(search.ply) ? search.ply[0] : search.ply;
  const san = Array.isArray(search.san) ? search.san[0] : search.san;
  const fen = Array.isArray(search.fen) ? search.fen[0] : search.fen;
  const ply = Number(plyValue);
  const initialPosition: PgnPositionReference | null =
    plyValue && Number.isSafeInteger(ply) && ply > 0 && san && fen
      ? { ply, san, fen }
      : null;
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <main className="mx-auto max-w-[1600px]">
      <StudyEditorHeader
        study={data.study}
        categories={data.categories}
        students={data.students}
        assignedStudentIds={data.assignedStudentIds}
        activeChapterId={activeChapter?.id ?? null}
        demoMode={demoMode}
      />
      <div className="study-editor-grid">
        <ChapterManager
          studyId={data.study.id}
          chapters={data.chapters}
          activeChapterId={activeChapter?.id ?? null}
          demoMode={demoMode}
        />
        <section className="min-w-0 p-4 sm:p-6">
          {activeChapter ? (
            <PgnEditor
              studyId={data.study.id}
              studyTitle={data.study.title}
              chapter={activeChapter}
              chapters={data.chapters}
              initialPosition={initialPosition}
            />
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-border bg-panel px-5 py-12 text-center">
              <h1 className="text-xl font-semibold">No chapters yet</h1>
              <p className="mt-2 max-w-md text-sm text-text-muted">
                Add a chapter or import one or more PGN games to this study.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <AddChapterDialog studyId={data.study.id} />
                <ImportPgnDialog studyId={data.study.id} />
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
