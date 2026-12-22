import "server-only";

import { Chess } from "chess.js";
import type { PieceSymbol, Square } from "chess.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/src/types/database.types";
import { requireCoach, isUuid } from "@/src/lib/data/studies";
import {
  belongsToHomeworkTab,
  findHardestExercise,
  getFirstTryRate,
  getHomeworkScore,
  isAssignmentComplete,
  isCompletedLate,
  isHomeworkOverdue,
  type AssignmentStatus,
  type HomeworkTab,
} from "@/src/lib/homework/stats";
import type { HomeworkItemSelection } from "@/src/lib/homework/types";

type HomeworkRow = Tables<"homeworks">;
type HomeworkItemRow = Tables<"homework_items">;
type HomeworkAssigneeRow = Tables<"homework_assignees">;
type AttemptRow = Tables<"exercise_attempts">;
type HomeworkClient = SupabaseClient<Database>;

const HOMEWORK_SELECT =
  "id,coach_id,title,instructions,due_at,due_timezone,archived,is_draft,last_reminded_at,created_at,updated_at";

export interface HomeworkDashboardSummary {
  overdue: number;
  dueSoon: number;
  needsReview: number;
}

interface HomeworkCore {
  homeworks: HomeworkRow[];
  items: Pick<HomeworkItemRow, "id" | "homework_id" | "item_type" | "exercise_id" | "chapter_id" | "position">[];
  assignees: Pick<HomeworkAssigneeRow, "homework_id" | "student_id" | "status" | "completed_at">[];
}

export async function getCoachHomeworkReviewCount(supabase: HomeworkClient): Promise<number> {
  const { count, error } = await supabase
    .from("homework_assignees")
    .select("homework_id", { count: "exact", head: true })
    .eq("status", "completed");
  if (error) throw new Error(`Could not count homework submissions to review: ${error.message}`);
  return count ?? 0;
}

export async function getCoachHomeworkDashboardSummary(
  supabase: HomeworkClient,
  coachId: string,
  now: Date = new Date(),
): Promise<HomeworkDashboardSummary> {
  const core = await loadHomeworkCore(supabase, coachId);
  const assignmentsByHomework = groupBy(core.assignees, (assignee) => assignee.homework_id);
  const soonLimit = now.getTime() + 7 * 24 * 60 * 60 * 1000;
  let overdue = 0;
  let dueSoon = 0;

  for (const homework of core.homeworks) {
    if (homework.archived || homework.is_draft || !homework.due_at) continue;
    const assignees = assignmentsByHomework.get(homework.id) ?? [];
    if (assignees.some((assignee) => isHomeworkOverdue(
      homework.due_at,
      assignee.status as AssignmentStatus,
      now,
    ))) {
      overdue += 1;
    }
    const dueTime = new Date(homework.due_at).getTime();
    if (
      dueTime >= now.getTime() &&
      dueTime <= soonLimit &&
      assignees.some((assignee) => !isAssignmentComplete(assignee.status as AssignmentStatus))
    ) {
      dueSoon += 1;
    }
  }

  return {
    overdue,
    dueSoon,
    needsReview: core.assignees.filter((assignee) => assignee.status === "completed").length,
  };
}

export async function getHomeworkListData(tab: HomeworkTab) {
  const { supabase, user, profile } = await requireCoach();
  const core = await loadHomeworkCore(supabase, user.id);
  const itemsByHomework = groupBy(core.items, (item) => item.homework_id);
  const assigneesByHomework = groupBy(core.assignees, (assignee) => assignee.homework_id);
  const now = new Date();
  const counts = {
    active: core.homeworks.filter((homework) => belongsToHomeworkTab(
      "active",
      homework.archived,
      (assigneesByHomework.get(homework.id) ?? []).map(
        (assignee) => assignee.status as AssignmentStatus,
      ),
    )).length,
    needsReview: core.homeworks.filter((homework) =>
      (assigneesByHomework.get(homework.id) ?? []).some((assignee) => assignee.status === "completed"),
    ).length,
    past: core.homeworks.filter((homework) => belongsToHomeworkTab(
      "past",
      homework.archived,
      (assigneesByHomework.get(homework.id) ?? []).map(
        (assignee) => assignee.status as AssignmentStatus,
      ),
    )).length,
  };
  const rows = core.homeworks
    .filter((homework) => belongsToHomeworkTab(
      tab,
      homework.archived,
      (assigneesByHomework.get(homework.id) ?? []).map(
        (assignee) => assignee.status as AssignmentStatus,
      ),
    ))
    .map((homework) => {
      const items = itemsByHomework.get(homework.id) ?? [];
      const assignees = assigneesByHomework.get(homework.id) ?? [];
      const overdueCount = assignees.filter((assignee) => isHomeworkOverdue(
        homework.due_at,
        assignee.status as AssignmentStatus,
        now,
      )).length;
      const completeCount = assignees.filter((assignee) =>
        isAssignmentComplete(assignee.status as AssignmentStatus),
      ).length;
      const allNotStarted = assignees.every((assignee) => assignee.status === "assigned");

      return {
        id: homework.id,
        title: homework.title,
        instructions: homework.instructions,
        dueAt: homework.due_at,
        dueTimezone: homework.due_timezone,
        archived: homework.archived,
        isDraft: homework.is_draft,
        exercisesCount: items.filter((item) => item.item_type === "exercise").length,
        chaptersCount: items.filter((item) => item.item_type === "chapter").length,
        studentsCount: assignees.length,
        completeCount,
        overdueCount,
        statusLabel: homework.is_draft
          ? "Draft"
          : overdueCount > 0
            ? `${overdueCount} overdue`
            : allNotStarted
              ? "Not started"
              : "On track",
        needsReviewCount: assignees.filter((assignee) => assignee.status === "completed").length,
        updatedAt: homework.updated_at,
      };
    });

  return {
    rows,
    counts,
    isDemo: Boolean(process.env.NEXT_PUBLIC_DEMO_MODE === "true" || profile.is_demo),
  };
}

export async function getHomeworkEditorData(homeworkId?: string) {
  if (homeworkId && !isUuid(homeworkId)) return null;
  const { supabase, user, profile } = await requireCoach();
  let homework: HomeworkRow | null = null;
  if (homeworkId) {
    const { data, error } = await supabase
      .from("homeworks")
      .select(HOMEWORK_SELECT)
      .eq("id", homeworkId)
      .eq("coach_id", user.id)
      .maybeSingle();
    if (error) throw new Error(`Could not load homework: ${error.message}`);
    if (!data) return null;
    homework = data;
  }

  const [exerciseResult, studyResult, studentResult, itemsResult, assigneeResult, draftStudentsResult] =
    await Promise.all([
      supabase
        .from("exercises")
        .select("id,title,question,tags,difficulty,fen")
        .eq("coach_id", user.id)
        .order("updated_at", { ascending: false }),
      supabase.from("studies").select("id,title").eq("owner_id", user.id).order("title"),
      supabase.rpc("list_coach_homework_students"),
      homework
        ? supabase
            .from("homework_items")
            .select("id,homework_id,item_type,exercise_id,chapter_id,position")
            .eq("homework_id", homework.id)
            .order("position")
        : Promise.resolve({ data: [], error: null }),
      homework
        ? supabase
            .from("homework_assignees")
            .select("homework_id,student_id,status")
            .eq("homework_id", homework.id)
        : Promise.resolve({ data: [], error: null }),
      homework?.is_draft
        ? supabase
            .from("homework_draft_students")
            .select("homework_id,student_id")
            .eq("homework_id", homework.id)
        : Promise.resolve({ data: [], error: null }),
    ]);

  if (exerciseResult.error) throw new Error(`Could not load exercises: ${exerciseResult.error.message}`);
  if (studyResult.error) throw new Error(`Could not load studies: ${studyResult.error.message}`);
  if (studentResult.error) throw new Error(`Could not load students: ${studentResult.error.message}`);
  if (itemsResult.error) throw new Error(`Could not load homework items: ${itemsResult.error.message}`);
  if (assigneeResult.error) throw new Error(`Could not load homework students: ${assigneeResult.error.message}`);
  if (draftStudentsResult.error) throw new Error(`Could not load draft students: ${draftStudentsResult.error.message}`);

  const studies = studyResult.data;
  const studyIds = studies.map((study) => study.id);
  const chapterResult = studyIds.length
    ? await supabase
        .from("chapters")
        .select("id,study_id,title,position")
        .in("study_id", studyIds)
        .order("position")
    : { data: [], error: null };
  if (chapterResult.error) throw new Error(`Could not load chapters: ${chapterResult.error.message}`);

  const currentItems = itemsResult.data as HomeworkItemRow[];
  let attemptRows: Pick<AttemptRow, "item_id" | "student_id">[] = [];
  let chapterProgressRows: { item_id: string; student_id: string }[] = [];
  if (homework && currentItems.length > 0) {
    const [attemptResult, chapterProgressResult] = await Promise.all([
      supabase
        .from("exercise_attempts")
        .select("item_id,student_id")
        .eq("homework_id", homework.id),
      supabase
        .from("homework_chapter_progress")
        .select("item_id,student_id")
        .eq("homework_id", homework.id),
    ]);
    if (attemptResult.error) throw new Error(`Could not check exercise attempts: ${attemptResult.error.message}`);
    if (chapterProgressResult.error) throw new Error(`Could not check chapter progress: ${chapterProgressResult.error.message}`);
    attemptRows = attemptResult.data;
    chapterProgressRows = chapterProgressResult.data;
  }

  const exerciseMap = new Map(
    exerciseResult.data.map((exercise) => [exercise.id, exercise]),
  );
  const studyMap = new Map(studies.map((study) => [study.id, study.title]));
  const chapterMap = new Map(
    chapterResult.data.map((chapter) => [chapter.id, chapter]),
  );
  const activeItems = new Set([
    ...attemptRows.map((row) => row.item_id),
    ...chapterProgressRows.map((row) => row.item_id),
  ]);
  const items: HomeworkItemSelection[] = currentItems.map((item) => {
    if (item.item_type === "exercise" && item.exercise_id) {
      return {
        id: item.id,
        itemType: "exercise",
        exerciseId: item.exercise_id,
        title: exerciseMap.get(item.exercise_id)?.title ?? "Missing exercise",
        hasActivity: activeItems.has(item.id),
      };
    }
    const chapter = item.chapter_id ? chapterMap.get(item.chapter_id) : null;
    return {
      id: item.id,
      itemType: "chapter",
      chapterId: item.chapter_id ?? undefined,
      title: chapter?.title ?? "Missing chapter",
      subtitle: chapter ? studyMap.get(chapter.study_id) : undefined,
      hasActivity: activeItems.has(item.id),
    };
  });
  const assignees = assigneeResult.data as Pick<HomeworkAssigneeRow, "student_id" | "status">[];
  const selectedStudentIds = homework?.is_draft
    ? draftStudentsResult.data.map((row) => row.student_id)
    : assignees.map((row) => row.student_id);
  const startedStudentIds = new Set(
    assignees.filter((row) => row.status !== "assigned").map((row) => row.student_id),
  );

  return {
    homework: homework
      ? {
          id: homework.id,
          title: homework.title,
          instructions: homework.instructions,
          dueAt: homework.due_at,
          dueTimezone: homework.due_timezone,
          isDraft: homework.is_draft,
        }
      : null,
    items,
    exercises: exerciseResult.data.map((exercise) => ({
      id: exercise.id,
      title: exercise.title,
      question: exercise.question,
      tags: exercise.tags,
      difficulty: exercise.difficulty,
    })),
    chapters: chapterResult.data.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      studyId: chapter.study_id,
      studyTitle: studyMap.get(chapter.study_id) ?? "Study",
    })),
    students: studentResult.data.map((student) => ({
      id: student.id,
      name: student.full_name ?? "Student",
      hasStarted: startedStudentIds.has(student.id),
      alreadyAssigned: assignees.some((row) => row.student_id === student.id),
    })),
    selectedStudentIds,
    isDemo: Boolean(process.env.NEXT_PUBLIC_DEMO_MODE === "true" || profile.is_demo),
  };
}

export async function getHomeworkProgressData(homeworkId: string) {
  if (!isUuid(homeworkId)) return null;
  const { supabase, user, profile } = await requireCoach();
  const { data: homework, error: homeworkError } = await supabase
    .from("homeworks")
    .select(HOMEWORK_SELECT)
    .eq("id", homeworkId)
    .eq("coach_id", user.id)
    .maybeSingle();
  if (homeworkError) throw new Error(`Could not load homework: ${homeworkError.message}`);
  if (!homework || homework.is_draft) return null;

  const [itemsResult, assigneesResult] = await Promise.all([
    supabase
      .from("homework_items")
      .select("id,homework_id,item_type,exercise_id,chapter_id,position")
      .eq("homework_id", homeworkId)
      .order("position"),
    supabase
      .from("homework_assignees")
      .select("homework_id,student_id,status,started_at,completed_at,reviewed_at,coach_feedback,last_reminded_at,updated_at")
      .eq("homework_id", homeworkId)
      .order("created_at"),
  ]);
  if (itemsResult.error) throw new Error(`Could not load homework items: ${itemsResult.error.message}`);
  if (assigneesResult.error) throw new Error(`Could not load homework students: ${assigneesResult.error.message}`);

  const items = itemsResult.data as HomeworkItemRow[];
  const assignees = assigneesResult.data as HomeworkAssigneeRow[];
  const exerciseIds = [...new Set(items.flatMap((item) => item.exercise_id ? [item.exercise_id] : []))];
  const chapterIds = [...new Set(items.flatMap((item) => item.chapter_id ? [item.chapter_id] : []))];
  const studentIds = assignees.map((assignee) => assignee.student_id);
  const [exerciseResult, chapterResult, profileResult, attemptsResult, chapterProgressResult] =
    await Promise.all([
      exerciseIds.length
        ? supabase.from("exercises").select("id,title,fen").in("id", exerciseIds)
        : Promise.resolve({ data: [], error: null }),
      chapterIds.length
        ? supabase.from("chapters").select("id,title").in("id", chapterIds)
        : Promise.resolve({ data: [], error: null }),
      studentIds.length
        ? supabase.from("profiles").select("id,full_name").in("id", studentIds).eq("role", "student")
        : Promise.resolve({ data: [], error: null }),
      studentIds.length
        ? supabase
            .from("exercise_attempts")
            .select("homework_id,item_id,student_id,moves_played,wrong_moves,hints_used,time_spent_seconds,status,started_at,completed_at,updated_at")
            .eq("homework_id", homeworkId)
        : Promise.resolve({ data: [], error: null }),
      studentIds.length
        ? supabase
            .from("homework_chapter_progress")
            .select("item_id,student_id,reviewed_at")
            .eq("homework_id", homeworkId)
        : Promise.resolve({ data: [], error: null }),
    ]);
  if (exerciseResult.error) throw new Error(`Could not load exercises: ${exerciseResult.error.message}`);
  if (chapterResult.error) throw new Error(`Could not load chapters: ${chapterResult.error.message}`);
  if (profileResult.error) throw new Error(`Could not load students: ${profileResult.error.message}`);
  if (attemptsResult.error) throw new Error(`Could not load exercise attempts: ${attemptsResult.error.message}`);
  if (chapterProgressResult.error) throw new Error(`Could not load chapter progress: ${chapterProgressResult.error.message}`);

  const exerciseMap = new Map(exerciseResult.data.map((exercise) => [exercise.id, exercise]));
  const chapterMap = new Map(chapterResult.data.map((chapter) => [chapter.id, chapter.title]));
  const studentMap = new Map(profileResult.data.map((student) => [student.id, student.full_name ?? "Student"]));
  const attempts = attemptsResult.data as AttemptRow[];
  const chapterProgress = chapterProgressResult.data;
  const attemptByKey = new Map(attempts.map((attempt) => [
    `${attempt.student_id}:${attempt.item_id}`,
    attempt,
  ]));
  const chapterProgressByKey = new Map(chapterProgress.map((progress) => [
    `${progress.student_id}:${progress.item_id}`,
    progress,
  ]));

  const progressRows = assignees.map((assignee) => {
    const studentAttempts = items.flatMap((item) => {
      const attempt = attemptByKey.get(`${assignee.student_id}:${item.id}`);
      return attempt ? [attempt] : [];
    });
    const solvedCount = studentAttempts.filter((attempt) => attempt.status === "solved").length;
    const exerciseCount = items.filter((item) => item.item_type === "exercise").length;
    const doneCount = items.filter((item) => item.item_type === "chapter"
      ? chapterProgressByKey.has(`${assignee.student_id}:${item.id}`)
      : ["solved", "gave_up"].includes(
          attemptByKey.get(`${assignee.student_id}:${item.id}`)?.status ?? "",
        )).length;
    const complete = isAssignmentComplete(assignee.status as AssignmentStatus);
    const completedLate = isCompletedLate(homework.due_at, assignee.completed_at);
    const overdue = isHomeworkOverdue(
      homework.due_at,
      assignee.status as AssignmentStatus,
    );
    const activityTimes = [
      assignee.started_at,
      assignee.completed_at,
      ...studentAttempts.map((attempt) => attempt.updated_at),
      ...chapterProgress
        .filter((progress) => progress.student_id === assignee.student_id)
        .map((progress) => progress.reviewed_at),
    ].filter((value): value is string => Boolean(value));
    const lastActivity = activityTimes.sort().at(-1) ?? null;
    const totalTime = studentAttempts.reduce((total, attempt) => total + attempt.time_spent_seconds, 0);

    return {
      studentId: assignee.student_id,
      studentName: studentMap.get(assignee.student_id) ?? "Student",
      status: assignee.status,
      statusLabel: assignee.status === "reviewed"
        ? "Reviewed"
        : completedLate
          ? "Completed late"
          : assignee.status === "completed"
            ? "Completed"
            : overdue
              ? assignee.status === "assigned" ? "Not started · overdue" : "In progress · overdue"
              : assignee.status === "assigned" ? "Not started" : "In progress",
      overdue,
      completedLate,
      doneCount,
      totalCount: items.length,
      score: complete ? getHomeworkScore(solvedCount, exerciseCount) : null,
      timeSpentSeconds: totalTime,
      lastActivity,
      lastRemindedAt: assignee.last_reminded_at,
      feedback: assignee.coach_feedback,
      needsReview: assignee.status === "completed",
    };
  });

  const itemViews = items.map((item) => {
    const exercise = item.exercise_id ? exerciseMap.get(item.exercise_id) : null;
    const chapterTitle = item.chapter_id ? chapterMap.get(item.chapter_id) : null;
    const exerciseAttempts = attempts.filter((attempt) => attempt.item_id === item.id);
    const solvedFirstTry = exerciseAttempts.filter(
      (attempt) => attempt.status === "solved" && attempt.wrong_moves === 0,
    ).length;
    return {
      id: item.id,
      type: item.item_type,
      title: exercise?.title ?? chapterTitle ?? "Homework item",
      fen: exercise?.fen ?? null,
      attempted: exerciseAttempts.length,
      solvedFirstTry,
      firstTryRate: getFirstTryRate(solvedFirstTry, exerciseAttempts.length),
    };
  });
  const hardestExercise = findHardestExercise(
    itemViews
      .filter((item) => item.type === "exercise")
      .map((item) => ({
        exerciseId: item.id,
        title: item.title,
        attempted: item.attempted,
        solvedFirstTry: item.solvedFirstTry,
      })),
  );

  return {
    homework: {
      id: homework.id,
      title: homework.title,
      instructions: homework.instructions,
      dueAt: homework.due_at,
      dueTimezone: homework.due_timezone,
      archived: homework.archived,
      isDraft: homework.is_draft,
      lastRemindedAt: homework.last_reminded_at,
    },
    items: itemViews,
    students: progressRows,
    hardestExercise: hardestExercise
      ? { ...hardestExercise, itemId: hardestExercise.exerciseId }
      : null,
    isDemo: Boolean(process.env.NEXT_PUBLIC_DEMO_MODE === "true" || profile.is_demo),
  };
}

export async function getHomeworkStudentReviewData(homeworkId: string, studentId: string) {
  if (!isUuid(homeworkId) || !isUuid(studentId)) return null;
  const { supabase, user } = await requireCoach();
  const [homeworkResult, assigneeResult, profileResult] = await Promise.all([
    supabase
      .from("homeworks")
      .select(HOMEWORK_SELECT)
      .eq("id", homeworkId)
      .eq("coach_id", user.id)
      .maybeSingle(),
    supabase
      .from("homework_assignees")
      .select("homework_id,student_id,status,completed_at,reviewed_at,coach_feedback")
      .eq("homework_id", homeworkId)
      .eq("student_id", studentId)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("id,full_name")
      .eq("id", studentId)
      .eq("role", "student")
      .maybeSingle(),
  ]);
  if (homeworkResult.error) throw new Error(`Could not load homework: ${homeworkResult.error.message}`);
  if (assigneeResult.error) throw new Error(`Could not load student submission: ${assigneeResult.error.message}`);
  if (profileResult.error) throw new Error(`Could not load student: ${profileResult.error.message}`);
  if (!homeworkResult.data || homeworkResult.data.is_draft || !assigneeResult.data || !profileResult.data) {
    return null;
  }

  const { data: items, error: itemsError } = await supabase
    .from("homework_items")
    .select("id,homework_id,item_type,exercise_id,chapter_id,position")
    .eq("homework_id", homeworkId)
    .order("position");
  if (itemsError) throw new Error(`Could not load homework items: ${itemsError.message}`);
  const exerciseIds = items.flatMap((item) => item.exercise_id ? [item.exercise_id] : []);
  const chapterIds = items.flatMap((item) => item.chapter_id ? [item.chapter_id] : []);
  const [exerciseResult, chapterResult, attemptResult, chapterProgressResult] = await Promise.all([
    exerciseIds.length
      ? supabase.from("exercises").select("id,title,fen").in("id", exerciseIds)
      : Promise.resolve({ data: [], error: null }),
    chapterIds.length
      ? supabase.from("chapters").select("id,title").in("id", chapterIds)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from("exercise_attempts")
      .select("item_id,accepted_moves,moves_played,wrong_moves,hints_used,time_spent_seconds,status,started_at,completed_at,updated_at")
      .eq("homework_id", homeworkId)
      .eq("student_id", studentId),
    supabase
      .from("homework_chapter_progress")
      .select("item_id,reviewed_at")
      .eq("homework_id", homeworkId)
      .eq("student_id", studentId),
  ]);
  if (exerciseResult.error) throw new Error(`Could not load exercises: ${exerciseResult.error.message}`);
  if (chapterResult.error) throw new Error(`Could not load chapters: ${chapterResult.error.message}`);
  if (attemptResult.error) throw new Error(`Could not load exercise attempts: ${attemptResult.error.message}`);
  if (chapterProgressResult.error) throw new Error(`Could not load chapter progress: ${chapterProgressResult.error.message}`);

  const exerciseMap = new Map(exerciseResult.data.map((exercise) => [exercise.id, exercise]));
  const chapterMap = new Map(chapterResult.data.map((chapter) => [chapter.id, chapter.title]));
  const attemptMap = new Map(attemptResult.data.map((attempt) => [attempt.item_id, attempt]));
  const chapterProgressMap = new Map(chapterProgressResult.data.map((progress) => [progress.item_id, progress]));
  const itemReviews = items.map((item) => {
    if (item.item_type === "chapter") {
      const chapter = item.chapter_id ? chapterMap.get(item.chapter_id) : null;
      const progress = chapterProgressMap.get(item.id);
      return {
        id: item.id,
        type: "chapter" as const,
        title: chapter ?? "Chapter",
        reviewedAt: progress?.reviewed_at ?? null,
      };
    }
    const exercise = item.exercise_id ? exerciseMap.get(item.exercise_id) : null;
    const attempt = attemptMap.get(item.id);
    const movesPlayed = toStringArray(attempt?.accepted_moves);
    const board = getPlayedBoard(exercise?.fen ?? "", movesPlayed);
    return {
      id: item.id,
      type: "exercise" as const,
      title: exercise?.title ?? "Exercise",
      fen: exercise?.fen ?? null,
      finalFen: board.fen,
      moves: board.san,
      tries: attempt
        ? attempt.wrong_moves + (attempt.status === "solved" ? 1 : 0)
        : 0,
      wrongMoves: attempt?.wrong_moves ?? 0,
      hintsUsed: attempt?.hints_used ?? 0,
      timeSpentSeconds: attempt?.time_spent_seconds ?? 0,
      status: attempt?.status ?? "not_started",
    };
  });

  return {
    homework: {
      id: homeworkResult.data.id,
      title: homeworkResult.data.title,
    },
    student: {
      id: profileResult.data.id,
      name: profileResult.data.full_name ?? "Student",
    },
    submission: {
      status: assigneeResult.data.status,
      feedback: assigneeResult.data.coach_feedback ?? "",
      reviewedAt: assigneeResult.data.reviewed_at,
      completedAt: assigneeResult.data.completed_at,
    },
    items: itemReviews,
  };
}

async function loadHomeworkCore(supabase: HomeworkClient, coachId: string): Promise<HomeworkCore> {
  const { data: homeworks, error: homeworkError } = await supabase
    .from("homeworks")
    .select(HOMEWORK_SELECT)
    .eq("coach_id", coachId)
    .order("updated_at", { ascending: false });
  if (homeworkError) throw new Error(`Could not load homework: ${homeworkError.message}`);
  if (homeworks.length === 0) return { homeworks, items: [], assignees: [] };

  const homeworkIds = homeworks.map((homework) => homework.id);
  const [itemsResult, assigneesResult] = await Promise.all([
    supabase
      .from("homework_items")
      .select("id,homework_id,item_type,exercise_id,chapter_id,position")
      .in("homework_id", homeworkIds)
      .order("position"),
    supabase
      .from("homework_assignees")
      .select("homework_id,student_id,status,completed_at")
      .in("homework_id", homeworkIds),
  ]);
  if (itemsResult.error) throw new Error(`Could not load homework items: ${itemsResult.error.message}`);
  if (assigneesResult.error) throw new Error(`Could not load homework students: ${assigneesResult.error.message}`);
  return { homeworks, items: itemsResult.data, assignees: assigneesResult.data };
}

function groupBy<T>(items: T[], keyFor: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyFor(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function getPlayedBoard(fen: string, moves: string[]): { fen: string; san: string[] } {
  if (!fen) return { fen: "", san: [] };
  try {
    const chess = new Chess(fen);
    const san: string[] = [];
    for (const move of moves) {
      const match = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(move);
      if (!match) continue;
      try {
        const played = chess.move({
          from: match[1] as Square,
          to: match[2] as Square,
          ...(match[3] ? { promotion: match[3] as PieceSymbol } : {}),
        });
        san.push(played.san);
      } catch {
        san.push(move);
      }
    }
    return { fen: chess.fen(), san };
  } catch {
    return { fen, san: [] };
  }
}