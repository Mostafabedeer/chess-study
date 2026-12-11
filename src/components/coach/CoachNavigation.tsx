"use client";

import AppNav from "@/src/components/navigation/AppNav";

export default function CoachNavigation({
  name,
  newCommentCount,
}: {
  name: string;
  newCommentCount: number;
}) {
  return <AppNav role="coach" name={name} newCommentCount={newCommentCount} />;
}
