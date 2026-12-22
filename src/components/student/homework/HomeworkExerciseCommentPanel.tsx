"use client";

import { useActionState, useEffect, useMemo, useRef } from "react";
import type { PgnPositionReference } from "@/src/lib/chess/pgn";
import {
  addStudentCommentAction,
  type CommentActionState,
} from "@/src/lib/data/comment-actions";
import type { StudentCommentMessage } from "@/src/components/student/StudentStudyViewer";

export default function HomeworkExerciseCommentPanel({
  chapterId,
  studentId,
  comments,
  position,
}: {
  chapterId: string;
  studentId: string;
  comments: StudentCommentMessage[];
  position: PgnPositionReference;
}) {
  const positionComments = useMemo(
    () => comments.filter((comment) =>
      comment.ply === position.ply &&
      comment.san === position.san &&
      comment.fen === position.fen,
    ),
    [comments, position],
  );
  const commentsById = useMemo(
    () => new Map(positionComments.map((comment) => [comment.id, comment])),
    [positionComments],
  );
  const roots = positionComments.filter(
    (comment) => comment.parentId === null && comment.authorId === studentId,
  );

  return (
    <section className="ui-card mt-4 p-4">
      <h2 className="text-sm font-semibold text-text">Your comments on {position.san}</h2>
      {roots.length === 0 ? (
        <p className="mt-2 text-sm text-text-muted">Ask your coach about this position.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {roots.map((root) => {
            const thread = positionComments.filter((comment) => belongsToThread(comment, root.id, commentsById));
            return (
              <article key={root.id} className="rounded-xl border border-border bg-panel-2 p-3">
                <CommentMessage author="You" body={root.body} />
                {thread.map((message) => (
                  <CommentMessage
                    key={message.id}
                    author={message.authorId === studentId ? "You" : "Coach reply"}
                    body={message.body}
                  />
                ))}
                <HomeworkCommentForm
                  chapterId={chapterId}
                  position={position}
                  parentId={root.id}
                  label="Add a follow-up"
                />
              </article>
            );
          })}
        </div>
      )}
      <HomeworkCommentForm
        chapterId={chapterId}
        position={position}
        parentId={null}
        label="Ask your coach about this position"
      />
    </section>
  );
}

function belongsToThread(
  comment: StudentCommentMessage,
  rootId: string,
  commentsById: Map<string, StudentCommentMessage>,
) {
  let parentId = comment.parentId;
  const visited = new Set<string>();
  while (parentId && !visited.has(parentId)) {
    if (parentId === rootId) return true;
    visited.add(parentId);
    parentId = commentsById.get(parentId)?.parentId ?? null;
  }
  return false;
}

function CommentMessage({ author, body }: { author: string; body: string }) {
  return (
    <div className="mb-3 last:mb-0">
      <p className="text-xs font-semibold text-accent">{author}</p>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-text-soft">
        {body}
      </p>
    </div>
  );
}

function HomeworkCommentForm({
  chapterId,
  position,
  parentId,
  label,
}: {
  chapterId: string;
  position: PgnPositionReference;
  parentId: string | null;
  label: string;
}) {
  const action = addStudentCommentAction.bind(null, chapterId, position, parentId);
  const [state, formAction, pending] = useActionState<CommentActionState | null, FormData>(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.sent) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="mt-3 flex flex-wrap gap-2">
      <label className="sr-only" htmlFor={`homework-comment-${chapterId}-${parentId ?? "new"}`}>
        {label}
      </label>
      <textarea
        id={`homework-comment-${chapterId}-${parentId ?? "new"}`}
        name="body"
        maxLength={2000}
        rows={2}
        placeholder={label}
        className="min-h-11 min-w-0 flex-1 resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
      >
        {pending ? "Sending…" : parentId ? "Send follow-up" : "Send"}
      </button>
      {state?.error && <p role="alert" className="basis-full text-sm text-text">{state.error}</p>}
      {state?.sent && <p role="status" className="basis-full text-sm text-text-soft">Sent to your coach.</p>}
    </form>
  );
}