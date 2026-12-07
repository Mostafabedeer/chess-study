export default function GamesLoading() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8" aria-busy="true">
      <div className="mb-7 h-9 w-56 animate-pulse rounded bg-panel-2" />
      <div className="mb-6 h-24 animate-pulse rounded-xl bg-panel-2" />
      <div className="h-[420px] animate-pulse rounded-xl bg-panel-2" />
    </main>
  );
}
