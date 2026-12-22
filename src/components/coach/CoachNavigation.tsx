"use client";

import AppNav from "@/src/components/navigation/AppNav";

export default function CoachNavigation({
  name,
  newCommentCount,
  homeworkReviewCount = 0,
}: {
  name: string;
  newCommentCount: number;
  homeworkReviewCount?: number;
}) {
  return (
    <AppNav
      role="coach"
      name={name}
      newCommentCount={newCommentCount}
      homeworkReviewCount={homeworkReviewCount}
    />
  );
}
