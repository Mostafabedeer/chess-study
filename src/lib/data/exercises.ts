import "server-only";

import { getExerciseStartingPosition } from "@/src/lib/chess/exercises";
import { requireCoach, isUuid } from "@/src/lib/data/studies";
import type { ExerciseDbClient } from "@/src/lib/data/exercise-db";

export interface ExerciseRow {
  id: string;
  coach_id: string;
  fen: string;
  title: string;
  question: string;
  tags: string[];
  difficulty: number;
  start_move_index: number | null;
  source: ExerciseSource;
  created_at: string;
  updated_at: string;
}

export interface ExerciseSource {
  type: "manual" | "study";
  study_id?: string;
  chapter_id?: string;
}

export interface ExerciseSolution {
  exercise_id: string;
  lines: string[][];
  checkmate_moves: { prefix: string[]; moves: string[] }[];
  accept_any_checkmate: boolean;
  hint: string | null;
  explanation: string | null;
}

export interface ExerciseLibraryItem extends ExerciseRow {
  homeworkCount: number;
  previewFen: string;
}

export async function getExerciseLibraryData(query = "", tag = "all") {
  const { supabase, user, profile } = await requireCoach();
  const db = supabase as unknown as ExerciseDbClient;
  const { data: exercises, error } = await db
    .from("exercises")
    .select("id,coach_id,fen,title,question,tags,difficulty,start_move_index,source,created_at,updated_at")
    .eq("coach_id", user.id)
    .order("updated_at", { ascending: false });
  if (error) throw new Error("Could not load exercises. Please try again.");

  const exerciseRows = Array.isArray(exercises) ? exercises as ExerciseRow[] : [];
  const usageCounts = new Map<string, Set<string>>();
  const solutionLines = new Map<string, string[][]>();
  if (exerciseRows.length > 0) {
    const { data: solutions, error: solutionsError } = await db
      .from("exercise_solutions")
      .select("exercise_id,lines")
      .in("exercise_id", exerciseRows.map((exercise) => exercise.id));
    if (solutionsError) throw new Error("Could not load exercise preview positions. Please try again.");
    const solutionRows = Array.isArray(solutions)
      ? solutions as { exercise_id: string; lines: string[][] }[]
      : [];
    for (const solution of solutionRows) {
      solutionLines.set(solution.exercise_id, solution.lines);
    }

    const { data: items, error: itemsError } = await db
      .from("homework_items")
      .select("exercise_id,homework_id")
      .in("exercise_id", exerciseRows.map((exercise) => exercise.id));
    if (itemsError) throw new Error("Could not load exercise usage. Please try again.");
    const usageRows = Array.isArray(items)
      ? items as { exercise_id: string | null; homework_id: string }[]
      : [];
    for (const item of usageRows) {
      if (!item.exercise_id) continue;
      const homeworkIds = usageCounts.get(item.exercise_id) ?? new Set<string>();
      homeworkIds.add(item.homework_id);
      usageCounts.set(item.exercise_id, homeworkIds);
    }
  }

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredExercises = exerciseRows.filter((exercise) => {
    const matchesQuery =
      !normalizedQuery ||
      [exercise.title, exercise.question, ...exercise.tags]
        .join(" ")
        .toLocaleLowerCase()
        .includes(normalizedQuery);
    const matchesTag = tag === "all" || exercise.tags.includes(tag);
    return matchesQuery && matchesTag;
  });

  return {
    exercises: filteredExercises.map((exercise) => ({
      ...exercise,
      homeworkCount: usageCounts.get(exercise.id)?.size ?? 0,
      previewFen: getExerciseStartingPosition(
        exercise.fen,
        solutionLines.get(exercise.id) ?? [],
        exercise.start_move_index,
      ) ?? exercise.fen,
    })),
    tags: [...new Set(exerciseRows.flatMap((exercise) => exercise.tags))].sort(),
    isDemo: Boolean(process.env.NEXT_PUBLIC_DEMO_MODE === "true" || profile.is_demo),
  };
}

export async function getExerciseForEditor(id: string) {
  if (!isUuid(id)) return null;
  const { supabase, user } = await requireCoach();
  const db = supabase as unknown as ExerciseDbClient;
  const { data: exercise, error } = await db
    .from("exercises")
    .select("id,coach_id,fen,title,question,tags,difficulty,start_move_index,source,created_at,updated_at")
    .eq("id", id)
    .eq("coach_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not load this exercise. Please try again.");
  if (!exercise) return null;

  const { data: solution, error: solutionError } = await db
    .from("exercise_solutions")
    .select("exercise_id,lines,checkmate_moves,accept_any_checkmate,hint,explanation")
    .eq("exercise_id", id)
    .maybeSingle();
  if (solutionError) throw new Error("Could not load this exercise. Please try again.");
  if (!solution) return null;
  return {
    exercise: exercise as ExerciseRow,
    solution: solution as ExerciseSolution,
  };
}