"use client";

import Link from "next/link";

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
  return (
    <nav
      aria-label="Study chapters"
      className="student-study-mobile-chapters mb-4 gap-2 overflow-x-auto px-4 pb-2"
    >
      {chapters.map((chapter, index) => (
        <Link
          key={chapter.id}
          href={`/my-studies/${studyId}?chapter=${chapter.id}`}
          aria-current={chapter.id === activeChapterId ? "page" : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            chapter.id === activeChapterId
              ? "border-accent bg-accent text-accent-text"
              : "border-border bg-panel-2 text-text-soft"
          }`}
        >
          {index + 1}. {chapter.title}
        </Link>
      ))}
    </nav>
  );
}
