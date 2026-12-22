"use server";

import { revalidatePath } from "next/cache";
import { isUuid, requireCoach } from "@/src/lib/data/studies";
import type { HomeworkSaveInput } from "@/src/lib/homework/types";

export type HomeworkActionResult = {
  id?: string;
  error?: string;
  confirmationCount?: number;
};

export async function saveHomeworkAction(
  input: HomeworkSaveInput,
): Promise<HomeworkActionResult> {
  if (!isHomeworkSaveInput(input)) return { error: "Enter valid homework details." };
  const { supabase } = await requireCoach();
  let timeZoneIsValid = true;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: input.dueTimezone }).format();
  } catch {
    timeZoneIsValid = false;
  }
  if (!timeZoneIsValid) return { error: "Choose a valid time zone." };

  const { data, error } = await supabase.rpc("save_coach_homework", {
    p_homework_id: input.homeworkId || null,
    p_title: input.title.trim(),
    p_instructions: input.instructions.trim(),
    p_due_at: input.dueAt,
    p_due_timezone: input.dueTimezone,
    p_item_specs: input.items.map((item) => ({
      ...(item.id ? { id: item.id } : {}),
      item_type: item.item_type,
      ...(item.exercise_id ? { exercise_id: item.exercise_id } : {}),
      ...(item.chapter_id ? { chapter_id: item.chapter_id } : {}),
    })),
    p_student_ids: [...new Set(input.studentIds)],
    p_assign: input.assign,
    p_confirm_remove_attempted: input.confirmRemoveAttempted ?? false,
  });
  if (error) return { error: `Could not save homework: ${error.message}` };

  const response = data as Record<string, unknown> | null;
  if (response?.needs_confirmation === true) {
    const count = Number(response.attempted_removal_count);
    return { confirmationCount: Number.isFinite(count) ? count : 1 };
  }
  if (typeof response?.id !== "string" || !isUuid(response.id)) {
    return { error: "Homework was saved but its ID could not be confirmed. Refresh and try again." };
  }

  revalidatePath("/homework");
  revalidatePath("/dashboard");
  revalidatePath(`/homework/${response.id}`);
  revalidatePath(`/homework/${response.id}/edit`);
  return { id: response.id };
}

export async function recordHomeworkReminderAction(
  homeworkId: string,
  studentId?: string,
): Promise<{ error?: string; remindedAt?: string }> {
  if (!isUuid(homeworkId) || (studentId && !isUuid(studentId))) {
    return { error: "Choose a valid homework reminder." };
  }
  const { supabase } = await requireCoach();
  const { data, error } = await supabase.rpc("record_homework_reminder", {
    p_homework_id: homeworkId,
    p_student_id: studentId ?? null,
  });
  if (error) return { error: `Could not record reminder: ${error.message}` };
  const remindedAt = (data as { reminded_at?: unknown } | null)?.reminded_at;
  if (typeof remindedAt !== "string") return { error: "Reminder time could not be confirmed." };
  revalidatePath("/homework");
  revalidatePath(`/homework/${homeworkId}`);
  return { remindedAt };
}

export async function markHomeworkReviewedAction(
  homeworkId: string,
  studentId: string,
  feedback: string,
): Promise<{ error?: string }> {
  if (
    !isUuid(homeworkId) ||
    !isUuid(studentId) ||
    typeof feedback !== "string" ||
    feedback.length > 4000
  ) {
    return { error: "Enter feedback of 4000 characters or fewer." };
  }
  const { supabase } = await requireCoach();
  const { error } = await supabase.rpc("mark_homework_reviewed", {
    p_homework_id: homeworkId,
    p_student_id: studentId,
    p_feedback: feedback,
  });
  if (error) return { error: `Could not mark this submission as reviewed: ${error.message}` };
  revalidatePath("/homework");
  revalidatePath(`/homework/${homeworkId}`);
  revalidatePath(`/homework/${homeworkId}/students/${studentId}`);
  revalidatePath("/dashboard");
  return {};
}

function isHomeworkSaveInput(value: unknown): value is HomeworkSaveInput {
  if (typeof value !== "object" || value === null) return false;
  const input = value as Partial<HomeworkSaveInput>;
  if (
    (input.homeworkId && !isUuid(input.homeworkId)) ||
    typeof input.title !== "string" ||
    input.title.trim().length < 1 ||
    input.title.length > 160 ||
    typeof input.instructions !== "string" ||
    input.instructions.length > 4000 ||
    typeof input.dueTimezone !== "string" ||
    input.dueTimezone.length > 100 ||
    (input.dueAt !== null && (
      typeof input.dueAt !== "string" ||
      !Number.isFinite(new Date(input.dueAt).getTime())
    )) ||
    !Array.isArray(input.items) ||
    input.items.length > 100 ||
    !Array.isArray(input.studentIds) ||
    input.studentIds.length > 500 ||
    typeof input.assign !== "boolean"
  ) {
    return false;
  }
  if (input.studentIds.some((id) => !isUuid(id))) return false;
  return input.items.every((item) =>
    typeof item === "object" &&
    item !== null &&
    (!item.id || isUuid(item.id)) &&
    (item.item_type === "exercise" || item.item_type === "chapter") &&
    (item.item_type === "exercise"
      ? Boolean(item.exercise_id && isUuid(item.exercise_id))
      : Boolean(item.chapter_id && isUuid(item.chapter_id))),
  );
}