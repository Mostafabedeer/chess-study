"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/src/lib/data/studies";
import { requireStudent } from "@/src/lib/data/students";

export interface StudentExerciseMoveResult {
  error?: string;
  correct?: boolean;
  solved?: boolean;
  alreadyFinished?: boolean;
  wrongMoves?: number;
  automaticReply?: string | null;
  explanation?: string | null;
  homeworkComplete?: boolean;
}

export async function submitStudentExerciseMoveAction(
  homeworkId: string,
  itemId: string,
  move: string,
): Promise<StudentExerciseMoveResult> {
  if (!isUuid(homeworkId) || !isUuid(itemId) || !isUci(move)) {
    return { error: "That move could not be submitted. Try again." };
  }
  const { supabase } = await requireStudent();
  const { data, error } = await supabase.rpc("submit_exercise_move", {
    p_homework_id: homeworkId,
    p_item_id: itemId,
    p_move: move,
  });
  if (error) return { error: "Could not check that move. Please try again." };

  const result = asRecord(data);
  if (!result || typeof result.correct !== "boolean") {
    return { error: "The move result could not be confirmed. Refresh and try again." };
  }
  const solved = result.solved === true;
  const homeworkComplete = solved
    ? await finishHomework(supabase, homeworkId)
    : false;
  revalidateStudentHomework(homeworkId);
  return {
    correct: result.correct,
    solved,
    alreadyFinished: result.already_finished === true,
    wrongMoves: readCount(result.wrong_moves),
    automaticReply: isUci(result.automatic_reply) ? result.automatic_reply : null,
    explanation: solved && typeof result.explanation === "string" ? result.explanation : null,
    homeworkComplete,
  };
}

export async function requestStudentExerciseHintAction(
  homeworkId: string,
  itemId: string,
): Promise<{ error?: string; hint?: string; hintsUsed?: number }> {
  if (!isUuid(homeworkId) || !isUuid(itemId)) {
    return { error: "That exercise is no longer available." };
  }
  const { supabase } = await requireStudent();
  const { data, error } = await supabase.rpc("request_exercise_hint", {
    p_homework_id: homeworkId,
    p_item_id: itemId,
  });
  if (error) return { error: "Could not request a hint. Please try again." };
  const result = asRecord(data);
  if (!result || typeof result.hint !== "string") {
    return { error: "A hint is not available for this exercise." };
  }
  revalidateStudentHomework(homeworkId);
  return { hint: result.hint, hintsUsed: readCount(result.hints_used) };
}

export async function giveUpStudentExerciseAction(
  homeworkId: string,
  itemId: string,
): Promise<{
  error?: string;
  givenUp?: boolean;
  solutionLines?: string[][];
  explanation?: string | null;
  homeworkComplete?: boolean;
}> {
  if (!isUuid(homeworkId) || !isUuid(itemId)) {
    return { error: "That exercise is no longer available." };
  }
  const { supabase } = await requireStudent();
  const { data, error } = await supabase.rpc("give_up_exercise", {
    p_homework_id: homeworkId,
    p_item_id: itemId,
  });
  if (error) return { error: "Three incorrect tries are required before revealing the solution." };
  const result = asRecord(data);
  if (!result || result.given_up !== true) {
    return { error: "The solution could not be revealed. Please try again." };
  }
  const homeworkComplete = await finishHomework(supabase, homeworkId);
  revalidateStudentHomework(homeworkId);
  return {
    givenUp: true,
    solutionLines: readSolutionLines(result.solution),
    explanation: typeof result.explanation === "string" ? result.explanation : null,
    homeworkComplete,
  };
}

export async function recordStudentHomeworkVisibleTimeAction(
  homeworkId: string,
  itemId: string,
  seconds: number,
): Promise<{ error?: string; timeSpentSeconds?: number }> {
  if (
    !isUuid(homeworkId) ||
    !isUuid(itemId) ||
    !Number.isInteger(seconds) ||
    seconds < 0 ||
    seconds > 60
  ) {
    return { error: "The active time could not be recorded." };
  }
  const { supabase } = await requireStudent();
  const { data, error } = await supabase.rpc("record_homework_visible_time", {
    p_homework_id: homeworkId,
    p_item_id: itemId,
    p_seconds: seconds,
  });
  if (error) return { error: "Could not save your active time. Please try again." };
  const timeSpentSeconds = readCount(asRecord(data)?.time_spent_seconds);
  return { timeSpentSeconds };
}

export async function markStudentChapterReviewedAction(
  homeworkId: string,
  itemId: string,
): Promise<{ error?: string; reviewed?: boolean; homeworkComplete?: boolean }> {
  if (!isUuid(homeworkId) || !isUuid(itemId)) {
    return { error: "That chapter is no longer available." };
  }
  const { supabase } = await requireStudent();
  const { data, error } = await supabase.rpc("mark_chapter_reviewed", {
    p_homework_id: homeworkId,
    p_item_id: itemId,
  });
  if (error) return { error: "Could not record this chapter review. Please try again." };
  const result = asRecord(data);
  if (!result || result.reviewed !== true) {
    return { error: "The chapter review could not be confirmed." };
  }
  const homeworkComplete = await finishHomework(supabase, homeworkId);
  revalidateStudentHomework(homeworkId);
  return { reviewed: true, homeworkComplete };
}

export async function finishStudentHomeworkAction(
  homeworkId: string,
): Promise<{ error?: string; completed?: boolean }> {
  if (!isUuid(homeworkId)) return { error: "That homework is no longer available." };
  const { supabase } = await requireStudent();
  try {
    const completed = await finishHomework(supabase, homeworkId);
    revalidateStudentHomework(homeworkId);
    return { completed };
  } catch {
    return { error: "Could not finish homework. Please try again." };
  }
}

async function finishHomework(
  supabase: Awaited<ReturnType<typeof requireStudent>>["supabase"],
  homeworkId: string,
): Promise<boolean> {
  const { data, error } = await supabase.rpc("finish_homework", {
    p_homework_id: homeworkId,
  });
  if (error) return false;
  return asRecord(data)?.completed === true;
}

function revalidateStudentHomework(homeworkId: string) {
  revalidatePath("/homework");
  revalidatePath("/student-homework");
  revalidatePath(`/homework/${homeworkId}/play`);
  revalidatePath(`/homework/${homeworkId}/results`);
}

function readSolutionLines(value: unknown): string[][] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((line): string[][] => {
    if (!Array.isArray(line)) return [];
    const moves = line.filter((move): move is string => isUci(move));
    return moves.length === line.length ? [moves] : [];
  });
}

function isUci(value: unknown): value is string {
  return typeof value === "string" && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(value);
}

function readCount(value: unknown): number {
  const count = Number(value);
  return Number.isInteger(count) && count >= 0 ? count : 0;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}