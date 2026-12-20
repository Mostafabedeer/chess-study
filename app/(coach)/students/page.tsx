import Link from "next/link";
import StudentAssignments from "@/src/components/coach/students/StudentAssignments";
import SessionStartDialog from "@/src/components/coach/SessionStartDialog";
import { getCoachActiveLiveSession } from "@/src/lib/data/live-sessions";
import {
  InviteStudentDialog,
  PendingInvitations,
} from "@/src/components/coach/students/StudentInvitations";
import { getCoachStudentsPageData } from "@/src/lib/data/students";
import { Card, EmptyState } from "@/src/components/ui";

export const instant = false;

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string | string[] }>;
}) {
  const search = await searchParams;
  const requestedStudentId = Array.isArray(search.student)
    ? search.student[0]
    : search.student;
  const [data, activeSession] = await Promise.all([
    getCoachStudentsPageData(requestedStudentId),
    getCoachActiveLiveSession(),
  ]);
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  let siteOrigin = "";

  if (configuredSiteUrl) {
    try {
      siteOrigin = new URL(configuredSiteUrl).origin;
    } catch {
      throw new Error("NEXT_PUBLIC_SITE_URL must be a valid URL.");
    }
  }

  return (
    <main className="coach-students-layout">
      <aside className="coach-students-sidebar">
        <h1 className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
          Students
        </h1>
        <nav aria-label="Students" className="flex flex-col gap-1">
          {data.students.map((student) => (
            <Link
              key={student.id}
              href={`/students?student=${student.id}`}
              aria-current={
                student.id === data.selectedStudent?.id ? "page" : undefined
              }
              className={`flex min-h-11 items-center rounded-lg px-3 outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                student.id === data.selectedStudent?.id
                  ? "bg-panel-2 text-text"
                  : "text-text-soft hover:bg-panel"
              }`}
            >
              <span>{student.full_name || "Student"}</span>
              <span className="coach-student-list-item__status">Active</span>
            </Link>
          ))}
        </nav>
        {data.students.length === 0 && (
          <p className="rounded-lg border border-border bg-panel px-3 py-4 text-sm text-text-muted">
            No students yet. Invite a student to get started.
          </p>
        )}
        <div className="coach-student-invite">
          <InviteStudentDialog demoMode={demoMode} />
        </div>
        <PendingInvitations
          invites={data.invites}
          siteOrigin={siteOrigin}
          demoMode={demoMode}
        />
      </aside>

      <section className="coach-students-content">
        {data.selectedStudent ? (
          <Card as="section" className="coach-student-detail">
            <header className="coach-student-detail__heading">
              <div>
                <h2>{data.selectedStudent.full_name || "Student"}</h2>
                <p>Assigned studies</p>
              </div>
              <SessionStartDialog
                studies={data.studies
                  .filter((study) => study.assigned)
                  .map((study) => ({
                    id: study.id,
                    title: study.title,
                    chapterId: study.chapterId,
                  }))}
                students={data.students}
                fixedStudentId={data.selectedStudent.id}
                fixedStudentName={data.selectedStudent.full_name ?? undefined}
                triggerLabel="Start session"
                activeSession={activeSession}
              />
            </header>
            <StudentAssignments
              studentId={data.selectedStudent.id}
              studies={data.studies}
              demoMode={demoMode}
            />
          </Card>
        ) : (
          <Card className="coach-students-empty-card">
            <EmptyState
              className="coach-students-empty"
              title={data.students.length === 0 ? "No students yet" : "Choose a student"}
              description={
                data.students.length === 0
                  ? "Invite a student and you can assign studies here."
                  : "Select a student to view and manage their assigned studies."
              }
            />
          </Card>
        )}
      </section>
    </main>
  );
}
