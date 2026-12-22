import { io } from "next/cache";
import { Suspense, type ReactNode } from "react";
import StudentNavigation from "@/src/components/student/StudentNavigation";
import { getStudentHomeworkBadgeCount } from "@/src/lib/data/homework-student";
import { requireStudent } from "@/src/lib/data/students";

export const instant = false;

export default function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <div className="student-app-shell">
      <Suspense fallback={<StudentNavigationFallback demoMode={demoMode} />}>
        <AuthenticatedStudentNavigation demoMode={demoMode} />
      </Suspense>
      {children}
    </div>
  );
}

async function AuthenticatedStudentNavigation({
  demoMode,
}: {
  demoMode: boolean;
}) {
  await io();
  const { supabase, profile } = await requireStudent();
  const homeworkCount = await getStudentHomeworkBadgeCount(supabase, profile.id);

  return (
    <StudentNavigation
      name={profile.full_name ?? "Student"}
      studentId={profile.id}
      demoMode={demoMode}
      homeworkCount={homeworkCount}
    />
  );
}

function StudentNavigationFallback({ demoMode }: { demoMode: boolean }) {
  return <StudentNavigation name="Student" studentId="" demoMode={demoMode} homeworkCount={0} />;
}
