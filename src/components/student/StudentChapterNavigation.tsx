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
  const activeIndex = chapters.findIndex(
    (chapter) => chapter.id === activeChapterId,
  );
  const previousChapter = chapters[activeIndex - 1];
  const nextChapter = chapters[activeIndex + 1];

  return (
    <nav
      aria-label="Chapter navigation"
      className="student-study-mobile-chapters mb-4 px-4 lg:px-0"
    >
      <button
        type="button"
        aria-label="Previous chapter"
        disabled={!previousChapter}
        onClick={() =>
          previousChapter &&
          router.push(`/my-studies/${studyId}?chapter=${previousChapter.id}`)
        }
        className="student-chapter-nav-button"
      >
        ‹
      </button>
      <label className="min-w-0 flex-1">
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
      <button
        type="button"
        aria-label="Next chapter"
        disabled={!nextChapter}
        onClick={() =>
          nextChapter &&
          router.push(`/my-studies/${studyId}?chapter=${nextChapter.id}`)
        }
        className="student-chapter-nav-button"
      >
        ›
      </button>
    </nav>
  );
}
