import Link from "next/link";
import StudentAssignments from "@/src/components/coach/students/StudentAssignments";
import SessionStartDialog from "@/src/components/coach/SessionStartDialog";
import {
  InviteStudentDialog,
  PendingInvitations,
} from "@/src/components/coach/students/StudentInvitations";
import { getCoachStudentsPageData } from "@/src/lib/data/students";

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
  const data = await getCoachStudentsPageData(requestedStudentId);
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
      <aside className="border-b border-border p-4 sm:p-6 lg:border-r lg:border-b-0">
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
              {student.full_name || "Student"}
            </Link>
          ))}
        </nav>
        {data.students.length === 0 && (
          <p className="rounded-lg border border-border bg-panel px-3 py-4 text-sm text-text-muted">
            No students yet. Invite a student to get started.
          </p>
        )}
        <div className="mt-4">
          <InviteStudentDialog demoMode={demoMode} />
        </div>
        <PendingInvitations
          invites={data.invites}
          siteOrigin={siteOrigin}
          demoMode={demoMode}
        />
      </aside>

      <section className="min-w-0 p-4 sm:p-6">
        {data.selectedStudent ? (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold">
                {data.selectedStudent.full_name || "Student"}: assigned studies
              </h2>
              <SessionStartDialog
                studies={data.studies
                  .filter((study) => study.assigned)
                  .map((study) => ({ id: study.id, title: study.title }))}
                fixedStudentId={data.selectedStudent.id}
                fixedStudentName={data.selectedStudent.full_name ?? undefined}
                triggerLabel="Start session"
              />
            </div>
            <StudentAssignments
              studentId={data.selectedStudent.id}
              studies={data.studies}
              demoMode={demoMode}
            />
          </>
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-border bg-panel px-6 py-10 text-center">
            <h2 className="text-xl font-semibold">No students yet</h2>
            <p className="mt-2 max-w-md text-text-muted">
              Invite a student and you can assign studies here.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
