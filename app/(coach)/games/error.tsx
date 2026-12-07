"use client";

export default function GamesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-xl font-semibold">Could not load the games database</h1>
      <p className="mt-2 text-sm text-text-muted">{error.message}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-semibold text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        Try again
      </button>
    </main>
  );
}
