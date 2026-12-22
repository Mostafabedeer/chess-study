import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json, Tables } from "@/src/types/database.types";
import type { StudentCommentMessage } from "@/src/components/student/StudentStudyViewer";
import { getStudentChapterComments } from "@/src/lib/data/comments";
import { isUuid } from "@/src/lib/data/studies";
import { requireStudent } from "@/src/lib/data/students";
import type { ExerciseSource } from "@/src/lib/data/exercises";
import {
  getHomeworkScore,
  isAssignmentComplete,
  isCompletedLate,
  isHomeworkOverdue,
} from "@/src/lib/homework/stats";
import {
  findPgnPositionForFen,
  getFirstIncompleteHomeworkItem,
  getStudentHomeworkBadgeCount as countHomeworkBadge,
  isStudentHomeworkDueSoon,
  isStudentHomeworkItemComplete,
  type StudentHomeworkBadgeAssignment,
  type StudentHomeworkProgressItem,
  type StudentHomeworkStatus,
} from "@/src/lib/homework/student";

type HomeworkClient = SupabaseClient<Database>;
type AssignmentRow = Pick<
  Tables<"homework_assignees">,
  "homework_id" | "status" | "started_at" | "completed_at" | "reviewed_at" | "coach_feedback"
>;
type HomeworkItemRow = Pick<
  Tables<"homework_items">,
  "id" | "homework_id" | "item_type" | "exercise_id" | "chapter_id" | "position"
>;
type AttemptRow = Pick<
  Tables<"exercise_attempts">,
  | "homework_id"
  | "item_id"
  | "status"
  | "wrong_moves"
  | "hints_used"
  | "time_spent_seconds"
  | "accepted_moves"
  | "moves_played"
  | "started_at"
  | "completed_at"
  | "updated_at"
>;
type ChapterProgressRow = Pick<
  Tables<"homework_chapter_progress">,
  "homework_id" | "item_id" | "reviewed_at"
>;

export interface StudentHomeworkListEntry {
  id: string;
  title: string;
  dueAt: string | null;
  dueTimezone: string;
  status: StudentHomeworkStatus;
  completedAt: string | null;
  completedLate: boolean;
  itemsCount: number;
  exercisesCount: number;
  chaptersCount: number;
  doneCount: number;
  solvedCount: number;
  score: number | null;
  dueSoon: boolean;
  overdue: boolean;
  isNew: boolean;
}

export interface StudentHomeworkItemData extends StudentHomeworkProgressItem {
  homeworkId: string;
  title: string;
  position: number;
  exerciseId: string | null;
  chapterId: string | null;
  question: string | null;
  fen: string | null;
  startMoveIndex: number | null;
  startMoves?: string[];
  exerciseSource: ExerciseSource | null;
  attempt: AttemptRow | null;
  chapterTitle: string | null;
  reviewedAt: string | null;
  chapter?: {
    studyId: string;
    studyTitle: string;
    pgn: string;
    orientation: "white" | "black";
  };
  hint?: string | null;
  explanation?: string | null;
  solutionLines?: string[][];
  commentContext?: {
    chapterId: string;
    position: { ply: number; san: string; fen: string };
    studentId: string;
    comments: StudentCommentMessage[];
  } | null;
}

export interface StudentHomeworkData {
  homework: {
    id: string;
    title: string;
    instructions: string;
    dueAt: string | null;
    dueTimezone: string;
  };
  assignment: AssignmentRow;
  items: StudentHomeworkItemData[];
  doneCount: number;
  solvedCount: number;
  exerciseCount: number;
  totalTimeSeconds: number;
  completedLate: boolean;
}

export async function getStudentHomeworkBadgeCount(
  supabase: HomeworkClient,
  studentId: string,
  now: Date = new Date(),
): Promise<number> {
  const { data: assignments, error: assignmentsError } = await supabase
    .from("homework_assignees")
    .select("homework_id,status")
    .eq("student_id", studentId);
  if (assignmentsError) {
    throw new Error(`Could not load homework navigation count: ${assignmentsError.message}`);
  }
  if (assignments.length === 0) return 0;

  const { data: homeworks, error: homeworksError } = await supabase
    .from("homeworks")
    .select("id,due_at,is_draft")
    .in("id", assignments.map((assignment) => assignment.homework_id))
    .eq("is_draft", false);
  if (homeworksError) {
    throw new Error(`Could not load homework due dates: ${homeworksError.message}`);
  }
  const dueByHomework = new Map(homeworks.map((homework) => [homework.id, homework.due_at]));
  const badgeAssignments: StudentHomeworkBadgeAssignment[] = assignments
    .filter((assignment) => dueByHomework.has(assignment.homework_id))
    .map((assignment) => ({
      status: asStudentStatus(assignment.status),
      dueAt: dueByHomework.get(assignment.homework_id) ?? null,
    }));
  return countHomeworkBadge(badgeAssignments, now);
}

export async function getStudentHomeworkListData(now: Date = new Date()) {
  const { supabase, user } = await requireStudent();
  const core = await loadStudentHomeworkCore(supabase, user.id);
  const homeworksById = new Map(core.homeworks.map((homework) => [homework.id, homework]));
  const itemsByHomework = groupBy(core.items, (item) => item.homework_id);
  const attemptsByItem = new Map(core.attempts.map((attempt) => [attempt.item_id, attempt]));
  const chaptersByItem = new Map(core.chapterProgress.map((progress) => [progress.item_id, progress]));

  const rows = core.assignments.flatMap((assignment): StudentHomeworkListEntry[] => {
    const homework = homeworksById.get(assignment.homework_id);
    if (!homework) return [];
    const items = itemsByHomework.get(homework.id) ?? [];
    const itemProgress = items.map((item) => ({
      id: item.id,
      itemType: item.item_type as "exercise" | "chapter",
      exerciseStatus: item.exercise_id ? attemptsByItem.get(item.id)?.status : null,
      reviewedAt: item.chapter_id ? chaptersByItem.get(item.id)?.reviewed_at : null,
    }));
    const doneCount = itemProgress.filter(isStudentHomeworkItemComplete).length;
    const exerciseCount = items.filter((item) => item.item_type === "exercise").length;
    const solvedCount = items.filter((item) =>
      item.item_type === "exercise" && attemptsByItem.get(item.id)?.status === "solved",
    ).length;
    const status = asStudentStatus(assignment.status);
    return [{
      id: homework.id,
      title: homework.title,
      dueAt: homework.due_at,
      dueTimezone: homework.due_timezone,
      status,
      completedAt: assignment.completed_at,
      completedLate: isCompletedLate(homework.due_at, assignment.completed_at),
      itemsCount: items.length,
      exercisesCount: exerciseCount,
      chaptersCount: items.length - exerciseCount,
      doneCount,
      solvedCount,
      score: isAssignmentComplete(status) ? getHomeworkScore(solvedCount, exerciseCount) : null,
      dueSoon: isStudentHomeworkDueSoon(homework.due_at, status, now),
      overdue: isHomeworkOverdue(homework.due_at, status, now),
      isNew: status === "assigned",
    }];
  });

  const active = rows
    .filter((row) => !isAssignmentComplete(row.status))
    .sort(compareDueDates);
  const completed = rows
    .filter((row) => isAssignmentComplete(row.status))
    .sort((left, right) => (right.completedAt ?? "").localeCompare(left.completedAt ?? ""));
  return { active, completed };
}

export async function getStudentHomeworkData(
  homeworkId: string,
  chapterItemId?: string,
  includeRunnerState = true,
): Promise<StudentHomeworkData | null> {
  if (!isUuid(homeworkId)) return null;
  const { supabase, user } = await requireStudent();
  const core = await loadStudentHomeworkCore(supabase, user.id, homeworkId);
  const assignment = core.assignments[0];
  const homework = core.homeworks[0];
  if (!assignment || !homework || homework.is_draft) return null;

  const exercises = await loadStudentExerciseRows(
    supabase,
    core.items.flatMap((item) => item.exercise_id ? [item.exercise_id] : []),
  );
  const exerciseById = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const exercisesWithStartMoves = includeRunnerState && exercises.some(
    (exercise) => (exercise.start_move_index ?? 0) > 0,
  );
  const startMovesResult = exercisesWithStartMoves
    ? await supabase.rpc("get_student_exercise_start_moves", { p_homework_id: homework.id })
    : { data: {}, error: null };
  if (startMovesResult.error) {
    throw new Error(`Could not load the exercise starting moves: ${startMovesResult.error.message}`);
  }
  const startMovesByItem = asRecord(startMovesResult.data);
  const attemptByItem = new Map(core.attempts.map((attempt) => [attempt.item_id, attempt]));
  const chapterProgressByItem = new Map(core.chapterProgress.map((progress) => [progress.item_id, progress]));
  const requestedChapterItemId = chapterItemId && core.items.some((item) =>
    item.id === chapterItemId && item.item_type === "chapter",
  ) ? chapterItemId : undefined;
  const activeChapterItemId = requestedChapterItemId ?? core.items.find((item) => {
    if (item.item_type === "chapter") return !chapterProgressByItem.has(item.id);
    const status = attemptByItem.get(item.id)?.status;
    return status !== "solved" && status !== "gave_up";
  })?.id;
  const chapterRows = await Promise.all(
    core.items
      .filter((item) => item.item_type === "chapter")
      .map(async (item) => [
        item.id,
        await getStudentHomeworkChapter(supabase, homework.id, item.id),
      ] as const),
  );
  const chapterByItem = new Map(chapterRows);
  const itemViews: StudentHomeworkItemData[] = [];

  for (const item of core.items) {
    const exercise = item.exercise_id ? exerciseById.get(item.exercise_id) : undefined;
    const startMoves = readUciMoves(startMovesByItem?.[item.id]);
    if (
      includeRunnerState &&
      exercise?.start_move_index &&
      startMoves.length !== exercise.start_move_index
    ) {
      throw new Error("Could not load the complete starting-move preview for this exercise.");
    }
    const attempt = attemptByItem.get(item.id) ?? null;
    const progress = chapterProgressByItem.get(item.id);
    const chapterDetails = chapterByItem.get(item.id) ?? null;
    itemViews.push({
      id: item.id,
      homeworkId: item.homework_id,
      itemType: item.item_type as "exercise" | "chapter",
      title: exercise?.title ?? chapterDetails?.chapter_title ?? "Homework item",
      position: item.position,
      exerciseId: item.exercise_id,
      chapterId: item.chapter_id,
      question: exercise?.question ?? null,
      fen: exercise?.fen ?? null,
      startMoveIndex: exercise?.start_move_index ?? null,
      startMoves,
      exerciseSource: exercise ? parseExerciseSource(exercise.source) : null,
      attempt,
      exerciseStatus: attempt?.status ?? null,
      reviewedAt: progress?.reviewed_at ?? null,
      chapterTitle: chapterDetails?.chapter_title ?? null,
      ...(item.id === activeChapterItemId && chapterDetails
        ? {
            chapter: {
              studyId: chapterDetails.study_id,
              studyTitle: chapterDetails.study_title,
              pgn: chapterDetails.pgn,
              orientation: chapterDetails.orientation === "black" ? "black" as const : "white" as const,
            },
          }
        : {}),
    });
  }

  const enrichedItems: StudentHomeworkItemData[] = [];
  for (const item of itemViews) {
    if (!includeRunnerState || item.itemType !== "exercise" || !item.exerciseId || !item.fen) {
      enrichedItems.push(item);
      continue;
    }

    const attempt = item.attempt;
    let hint: string | null = null;
    let explanation: string | null = null;
    let solutionLines: string[][] | undefined;
    if (attempt?.hints_used) {
      const { data: revealedHint, error: hintError } = await supabase.rpc(
        "get_student_exercise_hint",
        { p_homework_id: homework.id, p_item_id: item.id },
      );
      if (hintError) throw new Error(`Could not restore the exercise hint: ${hintError.message}`);
      hint = revealedHint;
    }
    if (attempt?.status === "solved") {
      const { data, error } = await supabase.rpc("submit_exercise_move", {
        p_homework_id: homework.id,
        p_item_id: item.id,
        p_move: "",
      });
      if (error) throw new Error(`Could not restore the solved exercise: ${error.message}`);
      explanation = asRecord(data)?.explanation as string | null ?? null;
    } else if (attempt?.status === "gave_up") {
      const { data, error } = await supabase.rpc("give_up_exercise", {
        p_homework_id: homework.id,
        p_item_id: item.id,
      });
      if (error) throw new Error(`Could not restore the revealed solution: ${error.message}`);
      const result = asRecord(data);
      explanation = typeof result?.explanation === "string" ? result.explanation : null;
      solutionLines = readSolutionLines(result?.solution);
    }

    let commentContext: StudentHomeworkItemData["commentContext"] = null;
    if (
      (attempt?.status === "solved" || attempt?.status === "gave_up") &&
      item.exerciseSource
    ) {
      commentContext = await loadExerciseCommentContext(
          supabase,
          user.id,
          item.exerciseSource,
          item.fen,
      );
    }
    enrichedItems.push({ ...item, hint, explanation, solutionLines, commentContext });
  }

  const doneCount = enrichedItems.filter(isStudentHomeworkItemComplete).length;
  const exerciseItems = enrichedItems.filter((item) => item.itemType === "exercise");
  const solvedCount = exerciseItems.filter((item) => item.exerciseStatus === "solved").length;
  const totalTimeSeconds = exerciseItems.reduce(
    (total, item) => total + (item.attempt?.time_spent_seconds ?? 0),
    0,
  );

  return {
    homework: {
      id: homework.id,
      title: homework.title,
      instructions: homework.instructions,
      dueAt: homework.due_at,
      dueTimezone: homework.due_timezone,
    },
    assignment: {
      homework_id: assignment.homework_id,
      status: assignment.status,
      started_at: assignment.started_at,
      completed_at: assignment.completed_at,
      reviewed_at: assignment.reviewed_at,
      coach_feedback: assignment.coach_feedback,
    },
    items: enrichedItems,
    doneCount,
    solvedCount,
    exerciseCount: exerciseItems.length,
    totalTimeSeconds,
    completedLate: isCompletedLate(homework.due_at, assignment.completed_at),
  };
}

export function getFirstStudentHomeworkItem(items: StudentHomeworkItemData[]) {
  return getFirstIncompleteHomeworkItem(items);
}

export async function finishStudentHomework(homeworkId: string): Promise<boolean> {
  if (!isUuid(homeworkId)) return false;
  const { supabase } = await requireStudent();
  const { data, error } = await supabase.rpc("finish_homework", {
    p_homework_id: homeworkId,
  });
  if (error) throw new Error(`Could not finish homework: ${error.message}`);
  return asRecord(data)?.completed === true;
}

async function loadStudentHomeworkCore(
  supabase: HomeworkClient,
  studentId: string,
  homeworkId?: string,
) {
  let assignmentQuery = supabase
    .from("homework_assignees")
    .select("homework_id,status,started_at,completed_at,reviewed_at,coach_feedback")
    .eq("student_id", studentId);
  if (homeworkId) assignmentQuery = assignmentQuery.eq("homework_id", homeworkId);
  const { data: assignments, error: assignmentsError } = await assignmentQuery;
  if (assignmentsError) throw new Error(`Could not load homework assignment: ${assignmentsError.message}`);
  if (assignments.length === 0) {
    return { assignments: [] as AssignmentRow[], homeworks: [], items: [], attempts: [], chapterProgress: [] };
  }

  const homeworkIds = assignments.map((assignment) => assignment.homework_id);
  const [homeworkResult, itemsResult, attemptsResult, chaptersResult] = await Promise.all([
    supabase
      .from("homeworks")
      .select("id,title,instructions,due_at,due_timezone,is_draft")
      .in("id", homeworkIds)
      .eq("is_draft", false),
    supabase
      .from("homework_items")
      .select("id,homework_id,item_type,exercise_id,chapter_id,position")
      .in("homework_id", homeworkIds)
      .order("position"),
    supabase
      .from("exercise_attempts")
      .select("homework_id,item_id,status,wrong_moves,hints_used,time_spent_seconds,accepted_moves,moves_played,started_at,completed_at,updated_at")
      .eq("student_id", studentId)
      .in("homework_id", homeworkIds),
    supabase
      .from("homework_chapter_progress")
      .select("homework_id,item_id,reviewed_at")
      .eq("student_id", studentId)
      .in("homework_id", homeworkIds),
  ]);
  if (homeworkResult.error) throw new Error(`Could not load assigned homework: ${homeworkResult.error.message}`);
  if (itemsResult.error) throw new Error(`Could not load homework items: ${itemsResult.error.message}`);
  if (attemptsResult.error) throw new Error(`Could not load your exercise attempts: ${attemptsResult.error.message}`);
  if (chaptersResult.error) throw new Error(`Could not load your chapter progress: ${chaptersResult.error.message}`);

  return {
    assignments: assignments as AssignmentRow[],
    homeworks: homeworkResult.data,
    items: itemsResult.data as HomeworkItemRow[],
    attempts: attemptsResult.data as AttemptRow[],
    chapterProgress: chaptersResult.data as ChapterProgressRow[],
  };
}

async function loadStudentExerciseRows(supabase: HomeworkClient, exerciseIds: string[]) {
  const ids = [...new Set(exerciseIds)];
  if (ids.length === 0) return [] as {
    id: string;
    title: string;
    question: string;
    fen: string;
    start_move_index: number | null;
    source: Json;
  }[];
  const { data, error } = await supabase
    .from("exercises")
    .select("id,title,question,fen,start_move_index,source")
    .in("id", ids);
  if (error) throw new Error(`Could not load assigned exercises: ${error.message}`);
  return data;
}

async function getStudentHomeworkChapter(
  supabase: HomeworkClient,
  homeworkId: string,
  itemId: string,
) {
  const { data, error } = await supabase.rpc("get_homework_chapter_for_student", {
    p_homework_id: homeworkId,
    p_item_id: itemId,
  });
  if (error) throw new Error(`Could not load assigned chapter: ${error.message}`);
  return data[0] ?? null;
}

async function loadExerciseCommentContext(
  supabase: HomeworkClient,
  studentId: string,
  source: ExerciseSource,
  fen: string,
) {
  if (source.type !== "study" || !source.study_id || !source.chapter_id) return null;
  const { data: assignment, error: assignmentError } = await supabase
    .from("assignments")
    .select("study_id")
    .eq("student_id", studentId)
    .eq("study_id", source.study_id)
    .maybeSingle();
  if (assignmentError) throw new Error(`Could not check the exercise source study: ${assignmentError.message}`);
  if (!assignment) return null;

  const { data: chapter, error: chapterError } = await supabase
    .from("chapters")
    .select("id,pgn")
    .eq("id", source.chapter_id)
    .eq("study_id", source.study_id)
    .maybeSingle();
  if (chapterError) throw new Error(`Could not load the exercise source chapter: ${chapterError.message}`);
  if (!chapter) return null;
  const position = findPgnPositionForFen(chapter.pgn, fen);
  if (!position) return null;

  const commentData = await getStudentChapterComments(chapter.id);
  return {
    chapterId: chapter.id,
    position,
    studentId: commentData.studentId,
    comments: commentData.comments,
  };
}

function parseExerciseSource(value: Json): ExerciseSource | null {
  const source = asRecord(value);
  if (source?.type === "manual") return { type: "manual" };
  if (
    source?.type === "study" &&
    typeof source.study_id === "string" &&
    typeof source.chapter_id === "string"
  ) {
    return { type: "study", study_id: source.study_id, chapter_id: source.chapter_id };
  }
  return null;
}

function readSolutionLines(value: unknown): string[][] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((line): string[][] => {
    if (!Array.isArray(line)) return [];
    const moves = line.filter((move): move is string =>
      typeof move === "string" && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move),
    );
    return moves.length === line.length ? [moves] : [];
  });
}

function readUciMoves(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((move): move is string =>
    typeof move === "string" && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move),
  );
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function asStudentStatus(status: string): StudentHomeworkStatus {
  if (status === "in_progress" || status === "completed" || status === "reviewed") return status;
  return "assigned";
}

function compareDueDates(left: StudentHomeworkListEntry, right: StudentHomeworkListEntry) {
  if (!left.dueAt) return right.dueAt ? 1 : left.title.localeCompare(right.title);
  if (!right.dueAt) return -1;
  return left.dueAt.localeCompare(right.dueAt);
}

function groupBy<T, K extends string>(items: T[], keyFor: (item: T) => K): Map<K, T[]> {
  const grouped = new Map<K, T[]>();
  for (const item of items) {
    const key = keyFor(item);
    const values = grouped.get(key) ?? [];
    values.push(item);
    grouped.set(key, values);
  }
  return grouped;
}