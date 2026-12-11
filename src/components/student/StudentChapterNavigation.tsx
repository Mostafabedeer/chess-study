"use client";

import { useRouter } from "next/navigation";

interface ChapterLink {
  id: string;
  title: string;
}

export default function StudentChapterNavigation({
  studyId,
  chapters,
  activeChapterId,
}: {
  studyId: string;
  chapters: ChapterLink[];
  activeChapterId: string;
}) {
  const router = useRouter();

  return (
    <label className="student-study-mobile-chapters mb-4 px-4 lg:px-0">
      <span className="sr-only">Study chapter</span>
      <select
        aria-label="Study chapter"
        value={activeChapterId}
        onChange={(event) =>
          router.push(
            `/my-studies/${studyId}?chapter=${event.currentTarget.value}`,
          )
        }
        className="min-h-11 w-full rounded-lg border border-border bg-panel-2 px-3 text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {chapters.map((chapter, index) => (
          <option key={chapter.id} value={chapter.id}>
            {index + 1}. {chapter.title}
          </option>
        ))}
      </select>
    </label>
  );
}
