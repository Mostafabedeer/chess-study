export default function AnalysisLoading() {
  return (
    <main className="analysis-page session-page" aria-busy="true">
      <header className="session-header">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-card-3" />
        <div className="h-10 w-48 animate-pulse rounded-lg bg-card-3" />
      </header>
      <div className="analysis-loading-workspace">
        <div className="analysis-loading-board" />
        <div className="analysis-loading-side">
          <div className="analysis-loading-card" />
          <div className="analysis-loading-card" />
          <div className="analysis-loading-card" />
        </div>
      </div>
    </main>
  );
}