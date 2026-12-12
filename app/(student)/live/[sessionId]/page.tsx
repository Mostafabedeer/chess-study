import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/src/components/ui";
import StudentLiveSessionPage from "@/src/components/student/StudentLiveSessionPage";
import { getStudentLiveSessionPageData } from "@/src/lib/data/student-live-sessions";
import { isUuid } from "@/src/lib/data/studies";
import { validateLiveState } from "@/src/lib/live/validate";

export const instant = false;

export default async function StudentLivePage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  if (!isUuid(sessionId)) notFound();

  const data = await getStudentLiveSessionPageData(sessionId);
  if (!data) notFound();

  if (data.session.ended) {
    return (
      <main className="student-live-ended">
        <p className="student-live-ended__eyebrow">Live session</p>
        <h1>Session ended</h1>
        <p>
          This live session with {data.coachName} has ended. You can continue
          studying the chapters at your own pace.
        </p>
        <ButtonLink href={`/my-studies/${data.study.id}/chapters`}>
          Open study chapters
        </ButtonLink>
        <Link href="/my-studies" className="student-live-ended__back">
          Back to My studies
        </Link>
      </main>
    );
  }

  const chapterIds = new Set(data.chapters.map((chapter) => chapter.id));
  const initialState = validateLiveState(data.session.state, chapterIds);

  return (
    <StudentLiveSessionPage
      studentId={data.studentId}
      studentName={data.studentName}
      coachId={data.session.coachId}
      coachName={data.coachName}
      studyId={data.study.id}
      studyTitle={data.study.title}
      sessionId={data.session.id}
      startedAt={data.session.startedAt}
      updatedAt={data.session.updatedAt}
      initialChapterId={data.session.chapterId}
      initialSharing={data.session.sharing}
      initialState={initialState?.sharing ? initialState : null}
      chapters={data.chapters}
      comments={data.comments}
    />
  );
}