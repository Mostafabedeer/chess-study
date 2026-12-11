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
import { Card, EmptyState } from "@/src/components/ui";

type ManagedChapter = ChapterRow & {
  moveCount: number | null;
  lastEdited: string;
};

export default function ChapterManager({
  studyId,
  chapters,
  activeChapterId,
  demoMode,
  studies,
}: {
  studyId: string;
  chapters: ManagedChapter[];
  activeChapterId: string | null;
  demoMode: boolean;
  studies: { id: string; title: string }[];
}) {
  return (
    <section className="coach-chapter-manager" aria-labelledby="chapter-list-heading">
      <header className="coach-chapter-manager__heading">
        <h2 id="chapter-list-heading">Chapters</h2>
        <div className="coach-chapter-manager__actions">
          <AddChapterDialog studyId={studyId} />
          <PgnImportDialog
            studies={studies}
            defaultDestination="study"
            defaultStudyId={studyId}
            demoMode={demoMode}
            triggerVariant="secondary"
          />
        </div>
      </header>
      {chapters.length > 0 ? (
        <Card className="coach-chapter-list-card">
          <ul className="coach-chapter-list">
            {chapters.map((chapter, index) => (
              <li key={chapter.id}>
                <ChapterItem
                  studyId={studyId}
                  chapter={chapter}
                  index={index}
                  count={chapters.length}
                  active={chapter.id === activeChapterId}
                  demoMode={demoMode}
                />
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card className="coach-chapter-empty-card">
          <EmptyState
            title="No chapters yet"
            description="Add a chapter or import a PGN to start building this study."
          />
        </Card>
      )}
    </section>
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
  chapter: ManagedChapter;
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
    <div className={`coach-chapter-item${active ? " coach-chapter-item--active" : ""}`}>
      <Link
        href={chapterHref}
        aria-current={active ? "page" : undefined}
        className="coach-chapter-row"
      >
        <span className="coach-chapter-row__number">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="coach-chapter-row__content">
          <strong>{chapter.title}</strong>
          <span>
            {chapter.moveCount === null
              ? "Move count unavailable"
              : `${chapter.moveCount} ${chapter.moveCount === 1 ? "move" : "moves"}`}
            <span aria-hidden="true"> · </span>
            edited {chapter.lastEdited}
          </span>
        </span>
      </Link>
      <button
        type="button"
        aria-label={`Actions for ${chapter.title}`}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
        className="coach-chapter-item__menu-trigger"
      >
        <span aria-hidden="true">···</span>
      </button>
      {menuOpen && (
        <div
          role="group"
          aria-label={`${chapter.title} actions`}
          className="coach-chapter-item__menu"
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
