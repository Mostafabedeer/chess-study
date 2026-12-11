import type { ReactNode } from "react";
import CoachNavigation from "@/src/components/coach/CoachNavigation";
import SiteFooter from "@/src/components/SiteFooter";
import { getCoachNewCommentCount } from "@/src/lib/data/comments";
import { requireCoach } from "@/src/lib/data/studies";

export const instant = false;

export default async function CoachLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { supabase, user, profile } = await requireCoach();
  const newCommentCount = await getCoachNewCommentCount(supabase, user.id);

  return (
    <div className="coach-app-shell">
      <CoachNavigation
        name={profile.full_name ?? "Coach"}
        newCommentCount={newCommentCount}
      />
      {children}
      <SiteFooter />
    </div>
  );
}
