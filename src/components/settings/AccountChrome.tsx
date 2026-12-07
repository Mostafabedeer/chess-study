import CoachNavigation from "@/src/components/coach/CoachNavigation";
import StudentNavigation from "@/src/components/student/StudentNavigation";

export default function AccountChrome({
  role,
  name,
  demoMode,
  newCommentCount,
}: {
  role: "coach" | "student";
  name: string;
  demoMode: boolean;
  newCommentCount: number;
}) {
  if (role === "coach") {
    return <CoachNavigation name={name} newCommentCount={newCommentCount} />;
  }
  return <StudentNavigation name={name} demoMode={demoMode} />;
}
