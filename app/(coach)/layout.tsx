import type { ReactNode } from "react";
import CoachNavigation from "@/src/components/coach/CoachNavigation";
import { requireCoach } from "@/src/lib/data/studies";

export const instant = false;

export default async function CoachLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { profile } = await requireCoach();

  return (
    <>
      <CoachNavigation name={profile.full_name ?? "Coach"} />
      {children}
    </>
  );
}
