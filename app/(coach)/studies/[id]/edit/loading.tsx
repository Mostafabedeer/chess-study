import { Card, Skeleton } from "@/src/components/ui";

export default function StudyEditorLoading() {
  return (
    <main className="animate-pulse" aria-busy="true" aria-label="Loading study editor">
      <div className="flex h-16 items-center border-b border-border bg-panel px-5">
        <Skeleton width="180px" />
      </div>
      <div className="grid gap-5 p-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <Card as="div" className="h-80">
          <Skeleton width="60%" />
          <Skeleton width="90%" height="42px" className="mt-5" />
          <Skeleton width="90%" height="42px" className="mt-2" />
        </Card>
        <div className="flex justify-center">
          <div className="aspect-square w-full max-w-[560px]">
            <Skeleton width="100%" height="100%" className="rounded-xl" />
          </div>
        </div>
      </div>
    </main>
  );
}
