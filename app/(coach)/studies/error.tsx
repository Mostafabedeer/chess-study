"use client";

export default function StudiesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-error-border bg-error-bg p-5"
      >
        <p>Could not load studies. Check your connection and try again.</p>
        <button
          type="button"
          onClick={reset}
          className="h-11 rounded-lg bg-panel-2 px-5 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
