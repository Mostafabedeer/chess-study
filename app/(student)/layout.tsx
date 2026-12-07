import type { ReactNode } from "react";
import StudentNavigation from "@/src/components/student/StudentNavigation";
import { requireStudent } from "@/src/lib/data/students";
import "./student.css";

export const instant = false;

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { profile } = await requireStudent();

  return (
    <>
      <StudentNavigation
        name={profile.full_name ?? "Student"}
        demoMode={process.env.NEXT_PUBLIC_DEMO_MODE === "true"}
      />
      {children}
    </>
  );
}
