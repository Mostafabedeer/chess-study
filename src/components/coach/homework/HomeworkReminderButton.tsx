"use client";

import { useState, useTransition } from "react";
import Button from "@/src/components/ui/Button";
import { recordHomeworkReminderAction } from "@/src/lib/data/homework-actions";

export default function HomeworkReminderButton({
  homeworkId,
  studentId,
  allStudents = false,
}: {
  homeworkId: string;
  studentId?: string;
  allStudents?: boolean;
}) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function recordReminder() {
    setMessage("");
    setError("");
    startTransition(async () => {
      const result = await recordHomeworkReminderAction(homeworkId, studentId);
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage("Reminder recorded. Email delivery will be available with notifications.");
    });
  }

  return (
    <span className="homework-reminder-control">
      <Button
        type="button"
        variant={allStudents ? "secondary" : "ghost"}
        size={allStudents ? "44" : "40"}
        disabled={isPending}
        onClick={recordReminder}
      >
        {isPending ? "Recording…" : allStudents ? "Send reminder to all" : "Remind"}
      </Button>
      {(message || error) && (
        <span className={error ? "homework-reminder-message homework-error-text" : "homework-reminder-message"} role={error ? "alert" : "status"}>
          {error || message}
        </span>
      )}
    </span>
  );
}