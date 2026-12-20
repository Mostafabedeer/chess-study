"use client";

import Button from "@/src/components/ui/Button";

export default function ExercisesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="exercise-error-page" role="alert">
      <h1>Exercises could not be loaded</h1>
      <p>Try again in a moment. Your saved exercise data has not been changed.</p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}