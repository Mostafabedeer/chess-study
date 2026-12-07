"use server";

import { requireCoach, isUuid } from "@/src/lib/data/studies";

export async function saveSessionNoteAction(
  studyId: string,
  studentId: string | null,
  body: string,
): Promise<{ error?: string }> {
  if (!isUuid(studyId) || (studentId !== null && !isUuid(studentId))) {
    return { error: "This session is no longer available." };
  }
  if (typeof body !== "string" || Array.from(body).length > 10000) {
    return { error: "Private notes must be 10,000 characters or fewer." };
  }

  const { supabase, user } = await requireCoach();
  const { data: study, error: studyError } = await supabase
    .from("studies")
    .select("id")
    .eq("id", studyId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (studyError) {
    throw new Error(`Could not verify study ownership: ${studyError.message}`);
  }
  if (!study) return { error: "This study is no longer available." };

  if (studentId) {
    const { data: assignment, error: assignmentError } = await supabase
      .from("assignments")
      .select("study_id")
      .eq("study_id", studyId)
      .eq("student_id", studentId)
      .maybeSingle();
    if (assignmentError) {
      throw new Error(
        `Could not verify the study assignment: ${assignmentError.message}`,
      );
    }
    if (!assignment) {
      return { error: "This student is not assigned to the study." };
    }
  }

  const existingResult = studentId
    ? await supabase
        .from("session_notes")
        .select("id")
        .eq("coach_id", user.id)
        .eq("study_id", studyId)
        .eq("student_id", studentId)
        .maybeSingle()
    : await supabase
        .from("session_notes")
        .select("id")
        .eq("coach_id", user.id)
        .eq("study_id", studyId)
        .is("student_id", null)
        .maybeSingle();
  if (existingResult.error) {
    throw new Error(
      `Could not check private session notes: ${existingResult.error.message}`,
    );
  }

  if (existingResult.data) {
    const { error } = await supabase
      .from("session_notes")
      .update({ body, updated_at: new Date().toISOString() })
      .eq("id", existingResult.data.id);
    if (error) {
      throw new Error(`Could not save private session notes: ${error.message}`);
    }
    return {};
  }

  if (body.length === 0) return {};

  const insertResult = await supabase.from("session_notes").insert({
    coach_id: user.id,
    study_id: studyId,
    student_id: studentId,
    body,
  });
  if (!insertResult.error) return {};
  if (insertResult.error.code !== "23505") {
    throw new Error(
      `Could not save private session notes: ${insertResult.error.message}`,
    );
  }

  const racedResult = studentId
    ? await supabase
        .from("session_notes")
        .select("id")
        .eq("coach_id", user.id)
        .eq("study_id", studyId)
        .eq("student_id", studentId)
        .maybeSingle()
    : await supabase
        .from("session_notes")
        .select("id")
        .eq("coach_id", user.id)
        .eq("study_id", studyId)
        .is("student_id", null)
        .maybeSingle();
  if (racedResult.error) {
    throw new Error(
      `Could not reload private session notes: ${racedResult.error.message}`,
    );
  }
  if (!racedResult.data) {
    throw new Error(
      `Could not save private session notes: ${insertResult.error.message}`,
    );
  }

  const { error: updateError } = await supabase
    .from("session_notes")
    .update({ body, updated_at: new Date().toISOString() })
    .eq("id", racedResult.data.id);
  if (updateError) {
    throw new Error(
      `Could not save private session notes: ${updateError.message}`,
    );
  }
  return {};
}
