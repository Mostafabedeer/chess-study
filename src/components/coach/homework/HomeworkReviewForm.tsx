"use client";

import { useState, useTransition, type FormEvent } from "react";
import Button from "@/src/components/ui/Button";
import Field from "@/src/components/ui/Field";
import { markHomeworkReviewedAction } from "@/src/lib/data/homework-actions";

export default function HomeworkReviewForm({
  homeworkId,
  studentId,
  initialFeedback,
  completed,
  reviewed,
}: {
  homeworkId: string;
  studentId: string;
  initialFeedback: string;
  completed: boolean;
  reviewed: boolean;
}) {
  const [feedback, setFeedback] = useState(initialFeedback);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    startTransition(async () => {
      const result = await markHomeworkReviewedAction(homeworkId, studentId, feedback);
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage("Feedback saved and marked as reviewed.");
    });
  }

  return (
    <form className="homework-review-form" onSubmit={submit}>
      <Field
        label="Feedback for the student"
        as="textarea"
        textareaProps={{
          value: feedback,
          onChange: (event) => setFeedback(event.target.value),
          maxLength: 4000,
          placeholder: "Add a note about this submission",
          disabled: !completed || isPending,
        }}
      />
      {error && <p className="homework-error" role="alert">{error}</p>}
      {message && <p className="homework-success" role="status">{message}</p>}
      {!completed && <p className="homework-summary-note">Feedback is available after this student completes the homework.</p>}
      <Button type="submit" disabled={!completed || isPending}>
        {isPending ? "Saving…" : reviewed ? "Save feedback and mark reviewed" : "Mark as reviewed"}
      </Button>
    </form>
  );
}