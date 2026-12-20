"use client";

import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import PgnViewer from "@/src/components/board/PgnViewer";
import {
  addStudentCommentAction,
  type CommentActionState,
} from "@/src/lib/data/comment-actions";
import type { PgnPositionReference } from "@/src/lib/chess/pgn";

export interface StudentCommentMessage {
  id: string;
  chapterId: string;
  authorId: string;
  parentId: string | null;
  ply: number | null;
  san: string | null;
  fen: string | null;
  body: string;
  createdAt: string;
}

export default function StudentStudyViewer({
  chapterId,
  studentId,
  pgn,
  orientation,
  comments,
}: {
  chapterId: string;
  studentId: string;
  pgn: string;
  orientation: "white" | "black";
  comments: StudentCommentMessage[];
}) {
  const [selectedPosition, setSelectedPosition] =
    useState<PgnPositionReference | null>(null);
  const commentPanel = (
    <StudentCommentPanel
      key={
        selectedPosition
          ? `${selectedPosition.ply}:${selectedPosition.san}:${selectedPosition.fen}`
          : "no-position"
      }
      chapterId={chapterId}
      studentId={studentId}
      comments={comments}
      position={selectedPosition}
    />
  );

  return (
    <PgnViewer
      pgn={pgn}
      orientation={orientation}
      navigationMobileOnly
      selectFirstMove
      onMoveSelected={setSelectedPosition}
      commentPanel={commentPanel}
    />
  );
}

function StudentCommentPanel({
  chapterId,
  studentId,
  comments,
  position,
}: {
  chapterId: string;
  studentId: string;
  comments: StudentCommentMessage[];
  position: PgnPositionReference | null;
}) {
  const positionComments = useMemo(
    () =>
      position
        ? comments.filter(
            (comment) =>
              comment.ply === position.ply &&
              comment.san === position.san &&
              comment.fen === position.fen,
          )
        : [],
    [comments, position],
  );
  const commentById = useMemo(
    () => new Map(positionComments.map((comment) => [comment.id, comment])),
    [positionComments],
  );
  const roots = positionComments.filter(
    (comment) => comment.parentId === null && comment.authorId === studentId,
  );

  return (
    <section className="ui-card mt-5 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-text">
        {position ? `Your comments on ${position.san}` : "Ask your coach"}
      </h3>
      {!position ? (
        <p className="mt-2 text-sm text-text-muted">
          Select a move to ask your coach about it.
        </p>
      ) : roots.length === 0 ? (
        <p className="mt-2 text-sm text-text-muted">
          No questions on this move yet.
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          {roots.map((root) => {
            const thread = positionComments
              .filter(
                (comment) =>
                  comment.id !== root.id &&
                  belongsToThread(comment, root.id, commentById),
              )
              .sort((left, right) =>
                left.createdAt.localeCompare(right.createdAt),
              );

            return (
              <article
                key={root.id}
                aria-label="Comment thread"
                className="rounded-xl border border-border bg-panel-2 p-3"
              >
                <CommentMessage author="You" body={root.body} />
                {thread.map((message) => (
                  <CommentMessage
                    key={message.id}
                    author={message.authorId === studentId ? "You" : "Coach reply"}
                    body={message.body}
                  />
                ))}
                <StudentCommentForm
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
      {position && (
        <StudentCommentForm
          chapterId={chapterId}
          position={position}
          parentId={null}
          label="Ask your coach about this move"
          placeholder="Ask your coach about this move"
        />
      )}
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

function StudentCommentForm({
  chapterId,
  position,
  parentId,
  label,
  placeholder,
}: {
  chapterId: string;
  position: PgnPositionReference;
  parentId: string | null;
  label: string;
  placeholder?: string;
}) {
  const action = addStudentCommentAction.bind(
    null,
    chapterId,
    position,
    parentId,
  );
  const [state, formAction, pending] = useActionState<
    CommentActionState | null,
    FormData
  >(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.sent) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="mt-3 flex flex-wrap gap-2"
    >
      <label className="sr-only" htmlFor={`comment-${chapterId}-${parentId ?? "new"}`}>
        {label}
      </label>
      <textarea
        id={`comment-${chapterId}-${parentId ?? "new"}`}
        name="body"
        maxLength={2000}
        rows={2}
        placeholder={placeholder ?? label}
        className="min-h-11 min-w-0 flex-1 resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
      >
        {pending ? "Sending..." : parentId ? "Send follow-up" : "Send"}
      </button>
      {state?.error && (
        <p role="alert" className="basis-full text-sm text-text">
          {state.error}
        </p>
      )}
    </form>
  );
}
