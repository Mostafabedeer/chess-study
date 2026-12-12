import { Suspense } from "react";
import { connection } from "next/server";
import { getCoachSessionData } from "@/src/lib/data/sessions";
import SessionMode from "@/src/components/coach/SessionMode";

export const instant = false;

export default function SessionPage(props: {
  params: Promise<{ studyId: string }>;
  searchParams: Promise<{
    student?: string | string[];
    chapter?: string | string[];
    live?: string | string[];
  }>;
}) {
  return (
    <Suspense fallback={<SessionFallback />}>
      <SessionContent {...props} />
    </Suspense>
  );
}

async function SessionContent({
  params,
  searchParams,
}: {
  params: Promise<{ studyId: string }>;
  searchParams: Promise<{
    student?: string | string[];
    chapter?: string | string[];
    live?: string | string[];
  }>;
}) {
  await connection();
  const [{ studyId }, search] = await Promise.all([params, searchParams]);
  const studentId = firstParam(search.student);
  const chapterId = firstParam(search.chapter);
  const liveSessionId = firstParam(search.live);
  const data = await getCoachSessionData(
    studyId,
    studentId,
    chapterId,
    liveSessionId,
  );

  return (
    <SessionMode
      key={data.liveSession?.id ?? "private-session"}
      studyId={data.study.id}
      studyTitle={data.study.title}
      studentId={data.studentId}
      studentName={data.studentName}
      coachId={data.coachId}
      liveSession={data.liveSession}
      chapters={data.chapters}
      activeChapterId={data.activeChapter?.id ?? null}
      initialNotes={data.notes}
    />
  );
}

function SessionFallback() {
  return (
    <main className="min-h-screen" aria-busy="true">
      <header className="flex min-h-[72px] items-center gap-4 border-b border-border px-6 py-3">
        <div className="h-6 w-40 animate-pulse rounded bg-panel-2" />
        <div className="h-4 w-48 animate-pulse rounded bg-panel-2" />
        <div className="ml-auto h-11 w-28 animate-pulse rounded-lg bg-panel-2" />
      </header>
      <div className="mx-auto max-w-[1360px] p-6">
        <div className="mb-4 h-11 w-full animate-pulse rounded-lg bg-panel-2" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,640px)_minmax(300px,420px)]">
          <div className="aspect-square w-full max-w-[640px] animate-pulse rounded-xl bg-panel-2" />
          <div className="flex flex-col gap-4">
            <div className="h-64 animate-pulse rounded-xl bg-panel-2" />
            <div className="h-48 animate-pulse rounded-xl bg-panel-2" />
            <div className="h-56 animate-pulse rounded-xl bg-panel-2" />
          </div>
        </div>
      </div>
    </main>
  );
}

function firstParam(value: string | string[] | undefined): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  return first || null;
}
