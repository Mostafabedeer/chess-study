"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/src/components/ui/Button";
import { deleteExerciseAction } from "@/src/lib/data/exercise-actions";

export default function ExerciseDeleteButton({ id }: { id: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function removeExercise() {
    if (!window.confirm("Delete this exercise? This cannot be undone.")) return;
    setPending(true);
    setError("");
    try {
      const result = await deleteExerciseAction(id);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setError("Could not delete this exercise. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="exercise-card__delete">
      <Button
        variant="danger"
        size="40"
        disabled={pending}
        onClick={removeExercise}
      >
        {pending ? "Deleting…" : "Delete"}
      </Button>
      {error && <p role="alert" className="exercise-card__error">{error}</p>}
    </div>
  );
}