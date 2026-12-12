import { io } from "next/cache";
import { Suspense, type ReactNode } from "react";
import StudentNavigation from "@/src/components/student/StudentNavigation";
import SiteFooter from "@/src/components/SiteFooter";
import { requireStudent } from "@/src/lib/data/students";
import "./student.css";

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
      <SiteFooter />
    </div>
  );
}

async function AuthenticatedStudentNavigation({
  demoMode,
}: {
  demoMode: boolean;
}) {
  await io();
  const { profile } = await requireStudent();

  return (
    <StudentNavigation
      name={profile.full_name ?? "Student"}
      studentId={profile.id}
      demoMode={demoMode}
    />
  );
}

function StudentNavigationFallback({ demoMode }: { demoMode: boolean }) {
  return <StudentNavigation name="Student" studentId="" demoMode={demoMode} />;
}
