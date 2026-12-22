"use server";

import { revalidatePath } from "next/cache";
import { Chess } from "chess.js";
import {
  buildCheckmateMoveSets,
  isValidExerciseStartMoveIndex,
  validateExerciseLines,
} from "@/src/lib/chess/exercises";
import { isUuid, requireCoach } from "@/src/lib/data/studies";
import type { ExerciseDbClient } from "@/src/lib/data/exercise-db";
import type { ExerciseSource } from "@/src/lib/data/exercises";

export interface ExerciseSaveInput {
  id?: string | null;
  fen: string;
  title: string;
  question: string;
  tags: string[];
  difficulty: number;
  lines: string[][];
  startMoveIndex: number | null;
  acceptAnyCheckmate: boolean;
  hint: string;
  explanation: string;
  source: ExerciseSource;
}

export type ExerciseActionResult = { id?: string; error?: string };

export async function saveExerciseAction(
  input: ExerciseSaveInput,
): Promise<ExerciseActionResult> {
  const { supabase, user } = await requireCoach();
  const db = supabase as unknown as ExerciseDbClient;
  if (!isExerciseSaveInput(input)) return { error: "Enter valid exercise details." };

  const fen = input.fen.trim();
  const title = input.title.trim();
  const question = input.question.trim();
  const hint = input.hint.trim();
  const explanation = input.explanation.trim();
  if (title.length < 1 || title.length > 160) {
    return { error: "Title must be between 1 and 160 characters." };
  }
  if (question.length < 1 || question.length > 500) {
    return { error: "Question must be between 1 and 500 characters." };
  }
  if (hint.length > 1000 || explanation.length > 4000) {
    return { error: "Hint or explanation is too long." };
  }
  if (!Number.isInteger(input.difficulty) || input.difficulty < 1 || input.difficulty > 5) {
    return { error: "Choose a difficulty from 1 to 5." };
  }

  let canonicalFen: string;
  try {
    canonicalFen = new Chess(fen).fen();
  } catch {
    return { error: "Enter a valid chess position (FEN)." };
  }
  const validatedLines = validateExerciseLines(canonicalFen, input.lines);
  if (!validatedLines.ok) return { error: validatedLines.error };
  if (!isValidExerciseStartMoveIndex(input.startMoveIndex, validatedLines.lines)) {
    return { error: "The selected starting move must be present in every matching solution line." };
  }

  const tags = normalizeTags(input.tags);
  if (!tags) return { error: "Use up to 16 tags, each no longer than 32 characters." };
  const source = await validateSource(db, user.id, input.source);
  if (!source) return { error: "The source study position is no longer available." };

  const exerciseFields = {
    fen: canonicalFen,
    title,
    question,
    tags,
    difficulty: input.difficulty,
    start_move_index: input.startMoveIndex,
    source,
    updated_at: new Date().toISOString(),
  };
  let exerciseId: string;
  let isNewExercise = false;
  if (input.id) {
    if (!isUuid(input.id)) return { error: "This exercise is no longer available." };
    const { data: updated, error } = await db
      .from("exercises")
      .update(exerciseFields)
      .eq("id", input.id)
      .eq("coach_id", user.id)
      .select("id")
      .maybeSingle();
    if (error) return { error: "Could not save this exercise. Please try again." };
    if (!updated) return { error: "This exercise is no longer available." };
    exerciseId = (updated as { id: string }).id;
  } else {
    const { data: created, error } = await db
      .from("exercises")
      .insert({ ...exerciseFields, coach_id: user.id })
      .select("id")
      .single();
    if (error || !created) return { error: "Could not save this exercise. Please try again." };
    exerciseId = (created as { id: string }).id;
    isNewExercise = true;
  }

  const { error: solutionError } = await db.from("exercise_solutions").upsert(
    {
      exercise_id: exerciseId,
      lines: validatedLines.lines,
      checkmate_moves: input.acceptAnyCheckmate
        ? buildCheckmateMoveSets(canonicalFen, validatedLines.lines)
        : [],
      accept_any_checkmate: input.acceptAnyCheckmate,
      hint: hint || null,
      explanation: explanation || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "exercise_id" },
  );
  if (solutionError) {
    if (isNewExercise) {
      await db.from("exercises").delete().eq("id", exerciseId).eq("coach_id", user.id);
    }
    return { error: "Could not save the exercise solution. Please try again." };
  }

  revalidatePath("/exercises");
  revalidatePath(`/exercises/${exerciseId}/edit`);
  return { id: exerciseId };
}

export async function deleteExerciseAction(id: string): Promise<ExerciseActionResult> {
  const { supabase, user, profile } = await requireCoach();
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true" || profile.is_demo) {
    return { error: "Deleting exercises is disabled in demo mode." };
  }
  if (!isUuid(id)) return { error: "This exercise is no longer available." };
  const db = supabase as unknown as ExerciseDbClient;

  const { data: usedBy, error: usageError } = await db
    .from("homework_items")
    .select("id")
    .eq("exercise_id", id)
    .limit(1)
    .maybeSingle();
  if (usageError) return { error: "Could not check exercise usage. Please try again." };
  if (usedBy) return { error: "This exercise is used in homework and cannot be deleted." };

  const { error } = await db
    .from("exercises")
    .delete()
    .eq("id", id)
    .eq("coach_id", user.id);
  if (error) {
    if (error.code === "23503") {
      return { error: "This exercise is used in homework and cannot be deleted." };
    }
    return { error: "Could not delete this exercise. Please try again." };
  }

  revalidatePath("/exercises");
  return {};
}

function isExerciseSaveInput(value: unknown): value is ExerciseSaveInput {
  if (!value || typeof value !== "object") return false;
  const input = value as Partial<ExerciseSaveInput>;
  return (
    typeof input.fen === "string" &&
    typeof input.title === "string" &&
    typeof input.question === "string" &&
    Array.isArray(input.tags) &&
    input.tags.every((tag) => typeof tag === "string") &&
    typeof input.difficulty === "number" &&
    Array.isArray(input.lines) &&
    (input.startMoveIndex === null || Number.isInteger(input.startMoveIndex)) &&
    typeof input.acceptAnyCheckmate === "boolean" &&
    typeof input.hint === "string" &&
    typeof input.explanation === "string" &&
    isExerciseSource(input.source) &&
    (input.id === undefined || input.id === null || typeof input.id === "string")
  );
}

function isExerciseSource(value: unknown): value is ExerciseSource {
  if (!value || typeof value !== "object") return false;
  const source = value as Partial<ExerciseSource>;
  return (
    source.type === "manual" ||
    (source.type === "study" &&
      typeof source.study_id === "string" &&
      typeof source.chapter_id === "string")
  );
}

function normalizeTags(input: string[]): string[] | null {
  const tags = [...new Set(input.map((tag) => tag.trim()).filter(Boolean))];
  if (tags.length > 16 || tags.some((tag) => tag.length > 32)) return null;
  return tags;
}

async function validateSource(
  db: ExerciseDbClient,
  coachId: string,
  source: ExerciseSource,
): Promise<ExerciseSource | null> {
  if (source.type === "manual") return { type: "manual" };
  const studyId = source.study_id;
  const chapterId = source.chapter_id;
  if (
    typeof studyId !== "string" ||
    typeof chapterId !== "string" ||
    !isUuid(studyId) ||
    !isUuid(chapterId)
  ) {
    return null;
  }
  const { data: study, error: studyError } = await db
    .from("studies")
    .select("id")
    .eq("id", studyId)
    .eq("owner_id", coachId)
    .maybeSingle();
  const studyRow = study as { id: string } | null;
  if (studyError || !studyRow) return null;
  const { data: chapter, error: chapterError } = await db
    .from("chapters")
    .select("id")
    .eq("id", chapterId)
    .eq("study_id", studyRow.id)
    .maybeSingle();
  const chapterRow = chapter as { id: string } | null;
  if (chapterError || !chapterRow) return null;
  return { type: "study", study_id: studyRow.id, chapter_id: chapterRow.id };
}