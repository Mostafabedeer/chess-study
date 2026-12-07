export default function Loading() {
  return (
    <main
      aria-label="Loading page"
      aria-busy="true"
      className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6"
    >
      <div className="h-9 w-48 animate-pulse rounded-lg bg-panel-2" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-36 animate-pulse rounded-xl border border-border bg-panel" />
        <div className="h-36 animate-pulse rounded-xl border border-border bg-panel" />
        <div className="h-36 animate-pulse rounded-xl border border-border bg-panel" />
      </div>
    </main>
  );
}
