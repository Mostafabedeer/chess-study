import CoachNavigation from "@/src/components/coach/CoachNavigation";
import StudentNavigation from "@/src/components/student/StudentNavigation";

export default function AccountChrome({
  role,
  name,
  studentId,
  demoMode,
  newCommentCount,
}: {
  role: "coach" | "student";
  name: string;
  studentId: string;
  demoMode: boolean;
  newCommentCount: number;
}) {
  if (role === "coach") {
    return <CoachNavigation name={name} newCommentCount={newCommentCount} />;
  }
  return <StudentNavigation name={name} studentId={studentId} demoMode={demoMode} />;
}
