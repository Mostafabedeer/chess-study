import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import StudyChapterPicker, {
  StudyChapterPickerFallback,
} from "@/src/components/studies/StudyChapterPicker";
import { getStudentStudyChapterSelectionData } from "@/src/lib/data/students";
import { isUuid } from "@/src/lib/data/studies";
import { getMainLineMoveCount, parsePgn } from "@/src/lib/chess/pgn";

export const instant = false;

export default function StudentStudyChaptersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<StudyChapterPickerFallback />}>
      <StudentStudyChaptersContent params={params} />
    </Suspense>
  );
}

async function StudentStudyChaptersContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await io();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const data = await getStudentStudyChapterSelectionData(id);
  if (!data) notFound();

  return (
    <StudyChapterPicker
      studyTitle={data.study.title}
      backHref="/my-studies"
      backLabel="My studies"
      chapters={data.chapters.map((chapter) => {
        const parsed = parsePgn(chapter.pgn);
        return {
          id: chapter.id,
          title: chapter.title,
          moveCount: parsed.ok ? getMainLineMoveCount(parsed.tree) : null,
        };
      })}
      chapterHref={(chapterId) =>
        `/my-studies/${data.study.id}?chapter=${chapterId}`
      }
      emptyMessage="Your coach has not added any chapters to this study yet."
    />
  );
}
