"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <section
        role="alert"
        className="rounded-xl border border-error-border bg-error-bg p-5 sm:p-6"
      >
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-text-soft">
          We could not load this page. Please try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-panel-2 px-5 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
