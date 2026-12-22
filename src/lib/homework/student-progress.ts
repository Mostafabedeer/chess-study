export type StudentHomeworkStatus = "assigned" | "in_progress" | "completed" | "reviewed";

export interface StudentHomeworkBadgeAssignment {
  status: StudentHomeworkStatus;
  dueAt: string | null;
}

export interface StudentHomeworkProgressItem {
  id: string;
  itemType: "exercise" | "chapter";
  exerciseStatus?: string | null;
  reviewedAt?: string | null;
}

export function isStudentHomeworkItemComplete(item: StudentHomeworkProgressItem): boolean {
  return item.itemType === "chapter"
    ? Boolean(item.reviewedAt)
    : item.exerciseStatus === "solved" || item.exerciseStatus === "gave_up";
}

export function getFirstIncompleteHomeworkItem<T extends StudentHomeworkProgressItem>(
  items: T[],
): T | null {
  return items.find((item) => !isStudentHomeworkItemComplete(item)) ?? null;
}

export function isStudentHomeworkDueSoon(
  dueAt: string | null,
  status: StudentHomeworkStatus,
  now: Date = new Date(),
): boolean {
  if (!dueAt || status === "completed" || status === "reviewed") return false;
  const dueTime = new Date(dueAt).getTime();
  return Number.isFinite(dueTime) && dueTime <= now.getTime() + 48 * 60 * 60 * 1000;
}

export function getStudentHomeworkBadgeCount(
  assignments: StudentHomeworkBadgeAssignment[],
  now: Date = new Date(),
): number {
  return assignments.filter((assignment) =>
    assignment.status !== "completed" &&
    assignment.status !== "reviewed" &&
    (assignment.status === "assigned" || isStudentHomeworkDueSoon(
      assignment.dueAt,
      assignment.status,
      now,
    )),
  ).length;
}