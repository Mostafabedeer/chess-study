export default function StudiesLoading() {
  return (
    <main
      aria-label="Loading studies"
      className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6"
    >
      <div className="h-9 w-40 animate-pulse rounded-lg bg-panel-2" />
      <div className="mt-6 flex gap-2">
        {[96, 112, 132, 104].map((width, index) => (
          <div
            key={index}
            className="h-11 animate-pulse rounded-full bg-panel-2"
            style={{ width }}
          />
        ))}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="h-40 animate-pulse rounded-xl border border-border bg-panel"
          />
        ))}
      </div>
    </main>
  );
}
