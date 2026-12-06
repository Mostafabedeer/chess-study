export default function StudyEditorLoading() {
  return (
    <main className="animate-pulse">
      <div className="h-16 border-b border-border bg-panel" />
      <div className="grid gap-5 p-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div className="h-80 rounded-xl bg-panel" />
        <div className="flex justify-center">
          <div className="aspect-square w-full max-w-[560px] rounded-xl bg-panel-2" />
        </div>
      </div>
    </main>
  );
}
