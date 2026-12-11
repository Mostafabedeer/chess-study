import Link from "next/link";
import CommentReplyForm from "@/src/components/coach/CommentReplyForm";
import { getCoachCommentsPageData } from "@/src/lib/data/comments";
import {
  Card,
  EmptyState,
  PageContainer,
  PageHeader,
  SegmentedLinks,
} from "@/src/components/ui";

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
    <PageContainer width="1040" className="coach-comments-page">
      <PageHeader
        title="Comments"
        actions={
          <SegmentedLinks
            label="Comment status"
            options={[
              { label: "New", href: "/comments", active: tab === "new" },
              {
                label: "Answered",
                href: "/comments?tab=answered",
                active: tab === "answered",
              },
            ]}
          />
        }
      />

      {comments.length === 0 ? (
        <Card className="coach-comments-empty">
          <EmptyState
            title={tab === "new" ? "No new comments" : "No answered comments"}
            description={
              tab === "new"
                ? "New questions from your students will appear here."
                : "Your replies will appear here once a question is answered."
            }
          />
        </Card>
      ) : (
        <Card className="coach-comments-list">
          <ul className="coach-comments-list__items">
            {comments.map((comment) => {
              const params = new URLSearchParams({
                chapter: comment.chapterId,
              });
              if (comment.ply !== null) params.set("ply", String(comment.ply));
              if (comment.san) params.set("san", comment.san);
              if (comment.fen) params.set("fen", comment.fen);
              const editorHref = `/studies/${comment.studyId}/edit?${params.toString()}`;

              return (
                <li key={comment.id} className="coach-comment-item">
                  <article>
                    <p className="coach-comment-item__meta">
                      <span className="font-semibold text-text">
                        {comment.studentName}
                      </span>{" "}
                      on {comment.studyTitle} · {formatMove(comment.ply, comment.san)} ·{" "}
                      <Link href={editorHref} className="coach-comment-item__editor-link">
                        Open in editor
                      </Link>
                    </p>
                    <p className="coach-comment-item__body">{comment.body}</p>
                    {tab === "new" ? (
                      <CommentReplyForm commentId={comment.id} />
                    ) : (
                      comment.reply && (
                        <p className="coach-comment-item__reply">
                          <span className="font-semibold text-accent">You replied:</span>{" "}
                          {comment.reply.body}
                        </p>
                      )
                    )}
                  </article>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </PageContainer>
  );
}

function formatMove(ply: number | null, san: string | null) {
  if (ply === null || !san) return "a position";
  const moveNumber = Math.ceil(ply / 2);
  return `${moveNumber}${ply % 2 === 0 ? "..." : "."}${san}`;
}
