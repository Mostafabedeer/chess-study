"use client";

import { useActionState, useEffect, useRef } from "react";
import Button from "@/src/components/ui/Button";
import {
  replyToStudentCommentAction,
  type CommentActionState,
} from "@/src/lib/data/comment-actions";

export default function CommentReplyForm({
  commentId,
}: {
  commentId: string;
}) {
  const action = replyToStudentCommentAction.bind(null, commentId);
  const [state, formAction, pending] = useActionState<
    CommentActionState,
    FormData
  >(action, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.sent) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="coach-comment-reply-form"
    >
      <label className="sr-only" htmlFor={`reply-${commentId}`}>
        Write a reply
      </label>
      <textarea
        id={`reply-${commentId}`}
        name="body"
        maxLength={2000}
        rows={2}
        placeholder="Write a reply"
        className="min-h-11 min-w-0 flex-1 resize-y rounded-lg border border-border bg-background px-4 py-2 text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
      <Button type="submit" variant="primary" size="46" disabled={pending}>
        {pending ? "Replying..." : "Reply"}
      </Button>
      {state.error && (
        <p role="alert" className="coach-comment-reply-form__error">
          {state.error}
        </p>
      )}
    </form>
  );
}
