import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import StudyChapterPicker, {
  StudyChapterPickerFallback,
} from "@/src/components/studies/StudyChapterPicker";
import {
  getStudyChapterSelectionData,
  isUuid,
} from "@/src/lib/data/studies";

export const instant = false;

export default function StudyChaptersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<StudyChapterPickerFallback />}>
      <StudyChaptersContent params={params} />
    </Suspense>
  );
}

async function StudyChaptersContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await io();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const data = await getStudyChapterSelectionData(id);
  if (!data) notFound();

  return (
    <StudyChapterPicker
      studyTitle={data.study.title}
      backHref="/studies"
      backLabel="Studies"
      chapters={data.chapters}
      chapterHref={(chapterId) =>
        `/studies/${data.study.id}/edit?chapter=${chapterId}`
      }
      emptyMessage="This study does not have any chapters yet."
      emptyAction={{
        href: `/studies/${data.study.id}/edit`,
        label: "Open editor to add a chapter",
      }}
    />
  );
}
