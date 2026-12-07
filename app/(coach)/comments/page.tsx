import Link from "next/link";
import CommentReplyForm from "@/src/components/coach/CommentReplyForm";
import { getCoachCommentsPageData } from "@/src/lib/data/comments";

export const instant = false;

export default async function CommentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const search = await searchParams;
  const requestedTab = Array.isArray(search.tab) ? search.tab[0] : search.tab;
  const tab = requestedTab === "answered" ? "answered" : "new";
  const comments = await getCoachCommentsPageData(tab);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <h1 className="text-[28px] font-semibold">Comments</h1>
        <nav aria-label="Comment status" className="flex gap-2">
          <CommentTab active={tab === "new"} href="/comments" label="New" />
          <CommentTab
            active={tab === "answered"}
            href="/comments?tab=answered"
            label="Answered"
          />
        </nav>
      </div>

      {comments.length === 0 ? (
        <p className="py-8 text-text-muted">
          {tab === "new" ? "No new comments" : "No answered comments"}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {comments.map((comment) => {
            const params = new URLSearchParams({
              chapter: comment.chapterId,
            });
            if (comment.ply !== null) params.set("ply", String(comment.ply));
            if (comment.san) params.set("san", comment.san);
            if (comment.fen) params.set("fen", comment.fen);
            const editorHref = `/studies/${comment.studyId}/edit?${params.toString()}`;

            return (
              <li key={comment.id} className="py-5">
                <article>
                  <p className="text-[15px] text-text-muted">
                    <span className="font-semibold text-text">
                      {comment.studentName}
                    </span>{" "}
                    on {comment.studyTitle}, {comment.chapterTitle},{" "}
                    {formatMove(comment.ply, comment.san)}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words leading-6 text-text-soft">
                    {comment.body}
                  </p>
                  <Link
                    href={editorHref}
                    className="mt-2 inline-flex min-h-11 items-center text-sm text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Open in editor
                  </Link>
                  {tab === "new" ? (
                    <CommentReplyForm commentId={comment.id} />
                  ) : (
                    comment.reply && (
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-text-muted">
                        <span className="font-semibold text-accent">
                          You replied:
                        </span>{" "}
                        {comment.reply.body}
                      </p>
                    )
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

function CommentTab({
  active,
  href,
  label,
}: {
  active: boolean;
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        active
          ? "border-accent bg-accent font-semibold text-accent-text"
          : "border-border bg-panel-2 text-text-soft hover:bg-border"
      }`}
    >
      {label}
    </Link>
  );
}

function formatMove(ply: number | null, san: string | null) {
  if (ply === null || !san) return "a position";
  const moveNumber = Math.ceil(ply / 2);
  return `${moveNumber}${ply % 2 === 0 ? "..." : "."}${san}`;
}
