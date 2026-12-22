"use client";

import Button from "@/src/components/ui/Button";

export default function BoardEditorError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="position-editor-page">
      <section className="position-editor-route-error" role="alert">
        <h1>Could not load the board editor</h1>
        <p>{error.message || "Something went wrong while preparing this position."}</p>
        <Button size="44" onClick={reset}>Try again</Button>
      </section>
    </main>
  );
}