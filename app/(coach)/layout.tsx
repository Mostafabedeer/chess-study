import type { ReactNode } from "react";
import CoachNavigation from "@/src/components/coach/CoachNavigation";
import { getCoachNewCommentCount } from "@/src/lib/data/comments";
import { getCoachHomeworkReviewCount } from "@/src/lib/data/homework";
import { requireCoach } from "@/src/lib/data/studies";

export const instant = false;

export default async function CoachLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { supabase, user, profile } = await requireCoach();
  const [newCommentCount, homeworkReviewCount] = await Promise.all([
    getCoachNewCommentCount(supabase, user.id),
    getCoachHomeworkReviewCount(supabase),
  ]);

  return (
    <div className="coach-app-shell">
      <CoachNavigation
        name={profile.full_name ?? "Coach"}
        newCommentCount={newCommentCount}
        homeworkReviewCount={homeworkReviewCount}
      />
      {children}
    </div>
  );
}
