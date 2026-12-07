"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AddChapterDialog,
  RenameChapterDialog,
} from "@/src/components/coach/studies/ChapterDialogs";
import PgnImportDialog from "@/src/components/coach/PgnImportDialog";
import { InlineError } from "@/src/components/coach/studies/StudiesDialogs";
import { deleteChapterAction, moveChapterAction } from "@/src/lib/data/study-actions";
import type { ChapterRow } from "@/src/lib/data/studies";

export default function ChapterManager({
  studyId,
  chapters,
  activeChapterId,
  demoMode,
  studies,
}: {
  studyId: string;
  chapters: ChapterRow[];
  activeChapterId: string | null;
  demoMode: boolean;
  studies: { id: string; title: string }[];
}) {
  return (
    <aside className="min-w-0 border-b border-border bg-background p-4 lg:border-r lg:border-b-0">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
        Chapters
      </h2>
      <div className="flex flex-col gap-2">
        {chapters.map((chapter, index) => (
          <ChapterItem
            key={chapter.id}
            studyId={studyId}
            chapter={chapter}
            index={index}
            count={chapters.length}
            active={chapter.id === activeChapterId}
            demoMode={demoMode}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <AddChapterDialog studyId={studyId} />
        <PgnImportDialog
          studies={studies}
          defaultDestination="study"
          defaultStudyId={studyId}
          demoMode={demoMode}
        />
      </div>
    </aside>
  );
}

function ChapterItem({
  studyId,
  chapter,
  index,
  count,
  active,
  demoMode,
}: {
  studyId: string;
  chapter: ChapterRow;
  index: number;
  count: number;
  active: boolean;
  demoMode: boolean;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const chapterHref = `/studies/${studyId}/edit?chapter=${chapter.id}`;

  function move(direction: "up" | "down") {
    setError("");
    startTransition(async () => {
      const result = await moveChapterAction(studyId, chapter.id, direction);
      if (result.error) setError(result.error);
      else {
        setMenuOpen(false);
        router.refresh();
      }
    });
  }

  function remove() {
    if (
      !window.confirm(
        `Delete "${chapter.title}"? This chapter and its comments will be removed.`,
      )
    ) {
      return;
    }

    setError("");
    startTransition(async () => {
      const result = await deleteChapterAction(studyId, chapter.id);
      if (result.error) setError(result.error);
      else {
        setMenuOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <div className="relative">
      <div
        className={`flex min-h-11 items-center gap-1 rounded-lg ${
          active ? "bg-panel-2" : "hover:bg-panel"
        }`}
      >
        <Link
          href={chapterHref}
          aria-current={active ? "page" : undefined}
          className="flex min-h-11 min-w-0 flex-1 items-center rounded-lg px-3 text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="truncate">{chapter.title}</span>
        </Link>
        <button
          type="button"
          aria-label={`Actions for ${chapter.title}`}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className="mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-text-muted outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
        >
          ⋯
        </button>
      </div>
      {menuOpen && (
        <div
          role="group"
          aria-label={`${chapter.title} actions`}
          className="absolute right-0 z-10 mt-1 flex w-48 flex-col rounded-xl border border-border bg-panel p-2 shadow-xl"
        >
          <button
            type="button"
            disabled={index === 0 || pending}
            onClick={() => move("up")}
            className={menuButton}
          >
            Move up
          </button>
          <button
            type="button"
            disabled={index === count - 1 || pending}
            onClick={() => move("down")}
            className={menuButton}
          >
            Move down
          </button>
          <RenameChapterDialog
            studyId={studyId}
            chapterId={chapter.id}
            title={chapter.title}
          />
          {!demoMode && (
            <button type="button" disabled={pending} onClick={remove} className={menuButton}>
              Delete
            </button>
          )}
        </div>
      )}
      {error && <InlineError className="mt-2">{error}</InlineError>}
    </div>
  );
}

const menuButton =
  "flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm text-text-soft outline-none hover:bg-panel-2 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50";
