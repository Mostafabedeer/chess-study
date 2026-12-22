export type HomeworkTab = "active" | "needs-review" | "past";

export type AssignmentStatus = "assigned" | "in_progress" | "completed" | "reviewed";

export interface ExerciseFirstTryStats {
  exerciseId: string;
  title: string;
  attempted: number;
  solvedFirstTry: number;
}

export function getHomeworkScore(solvedCount: number, exerciseCount: number): number | null {
  if (exerciseCount <= 0) return null;
  return Math.round((clampCount(solvedCount, exerciseCount) / exerciseCount) * 100);
}

export function getFirstTryRate(solvedFirstTry: number, attempted: number): number | null {
  if (attempted <= 0) return null;
  return Math.round((clampCount(solvedFirstTry, attempted) / attempted) * 100);
}

export function isAssignmentComplete(status: AssignmentStatus): boolean {
  return status === "completed" || status === "reviewed";
}

export function isHomeworkOverdue(
  dueAt: string | null,
  status: AssignmentStatus,
  now: Date = new Date(),
): boolean {
  return Boolean(dueAt && new Date(dueAt).getTime() < now.getTime() && !isAssignmentComplete(status));
}

export function isCompletedLate(dueAt: string | null, completedAt: string | null): boolean {
  return Boolean(
    dueAt &&
      completedAt &&
      Number.isFinite(new Date(dueAt).getTime()) &&
      Number.isFinite(new Date(completedAt).getTime()) &&
      new Date(completedAt).getTime() > new Date(dueAt).getTime(),
  );
}

export function belongsToHomeworkTab(
  tab: HomeworkTab,
  archived: boolean,
  statuses: AssignmentStatus[],
): boolean {
  const allComplete = statuses.length > 0 && statuses.every(isAssignmentComplete);
  const past = archived || allComplete;
  const needsReview = statuses.includes("completed");

  if (tab === "past") return past;
  if (tab === "needs-review") return needsReview;
  return !past;
}

export function findHardestExercise(
  exercises: ExerciseFirstTryStats[],
  minimumAttempts = 3,
  meaningfulGap = 20,
): ExerciseFirstTryStats | null {
  const eligible = exercises
    .filter((exercise) => exercise.attempted >= minimumAttempts)
    .map((exercise) => ({
      exercise,
      rate: getFirstTryRate(exercise.solvedFirstTry, exercise.attempted) ?? 100,
    }))
    .sort((left, right) => left.rate - right.rate);

  if (eligible.length < 2) return null;
  if (eligible[1].rate - eligible[0].rate < meaningfulGap) return null;
  return eligible[0].exercise;
}

function clampCount(count: number, maximum: number): number {
  if (!Number.isFinite(count)) return 0;
  return Math.min(Math.max(count, 0), maximum);
}