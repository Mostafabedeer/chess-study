"use client";

import Button from "@/src/components/ui/Button";

export default function HomeworkError({ reset }: { reset: () => void }) {
  return (
    <main className="homework-error-page">
      <section className="ui-card homework-error-card" role="alert">
        <h1>Homework could not be loaded</h1>
        <p>Something went wrong while loading this screen. Try again.</p>
        <Button type="button" onClick={reset}>Try again</Button>
      </section>
    </main>
  );
}