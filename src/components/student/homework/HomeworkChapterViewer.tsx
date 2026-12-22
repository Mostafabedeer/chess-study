"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PgnViewer from "@/src/components/board/PgnViewer";
import Button, { ButtonLink } from "@/src/components/ui/Button";
import { markStudentChapterReviewedAction } from "@/src/lib/data/homework-student-actions";
import type { StudentHomeworkItemData } from "@/src/lib/data/homework-student";
import { getMainLine, parsePgn } from "@/src/lib/chess/pgn";
import type { PgnNode } from "@/src/lib/chess/pgn";

export default function HomeworkChapterViewer({
  homework,
  item,
  chapterNumber,
  chapterTotal,
  nextHref,
}: {
  homework: { id: string; title: string; instructions: string };
  item: Omit<StudentHomeworkItemData, "chapter"> & {
    chapter: NonNullable<StudentHomeworkItemData["chapter"]>;
  };
  chapterNumber: number;
  chapterTotal: number;
  nextHref: string | null;
}) {
  const router = useRouter();
  const [reviewed, setReviewed] = useState(Boolean(item.reviewedAt));
  const [pending, setPending] = useState(false);
  const [homeworkComplete, setHomeworkComplete] = useState(false);
  const [error, setError] = useState("");
  const reviewStarted = useRef(Boolean(item.reviewedAt));
  const parsed = useMemo(() => parsePgn(item.chapter.pgn), [item.chapter.pgn]);
  const mainline = useMemo(
    () => parsed.ok ? getMainLine(parsed.tree) : [],
    [parsed],
  );
  const finalMainlineNode = mainline.at(-1) ?? null;

  const markReviewed = useCallback(async () => {
    if (reviewStarted.current) return;
    reviewStarted.current = true;
    setPending(true);
    setError("");
    const result = await markStudentChapterReviewedAction(homework.id, item.id);
    setPending(false);
    if (result.error) {
      reviewStarted.current = false;
      setError(result.error);
      return;
    }
    setReviewed(true);
    setHomeworkComplete(result.homeworkComplete === true);
  }, [homework.id, item.id]);

  const onMoveSelected = useCallback((node: PgnNode | null) => {
    if (node && finalMainlineNode && node === finalMainlineNode) void markReviewed();
  }, [finalMainlineNode, markReviewed]);

  useEffect(() => {
    if (!homeworkComplete) return;
    const timeout = window.setTimeout(() => router.replace(`/homework/${homework.id}/results`), 1800);
    return () => window.clearTimeout(timeout);
  }, [homework.id, homeworkComplete, router]);

  const asidePanel = (
    <aside className="homework-chapter-aside">
      <nav className="homework-chapter-breadcrumbs" aria-label="Breadcrumb">
        <ButtonLink href="/homework" variant="ghost" size="44">Homework</ButtonLink>
        <span aria-hidden="true">›</span>
        <span>{homework.title}</span>
      </nav>
      <p className="homework-chapter-aside__count">
        Chapter {chapterNumber} of {chapterTotal}
      </p>
      <h1>{item.title}</h1>
      {homework.instructions && <p>{homework.instructions}</p>}
      <p>Review this chapter through the final move. Reaching it marks the chapter as reviewed.</p>
      {error && <p className="homework-chapter-error" role="alert">{error}</p>}
      {reviewed ? (
        <p className="homework-chapter-reviewed" role="status">Chapter reviewed.</p>
      ) : (
        <Button type="button" size="44" disabled={pending} onClick={() => void markReviewed()}>
          {pending ? "Saving review…" : "Mark as reviewed"}
        </Button>
      )}
      {reviewed && (
        nextHref
          ? <ButtonLink href={nextHref} size="44">Next item</ButtonLink>
          : <ButtonLink href={`/homework/${homework.id}/results`} size="44">View results</ButtonLink>
      )}
    </aside>
  );

  return (
    <main className="student-homework-chapter" aria-label="Homework chapter viewer">
      <PgnViewer
        pgn={item.chapter.pgn}
        orientation={item.chapter.orientation}
        onMoveSelected={onMoveSelected}
        asidePanel={asidePanel}
        boardHeader={(
          <div className="homework-chapter-board-header">
            <p>{homework.title}</p>
            <h2>{item.title}</h2>
          </div>
        )}
      />
    </main>
  );
}