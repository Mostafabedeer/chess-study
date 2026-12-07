import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/supabase/server";
import { isUuid } from "@/src/lib/data/studies";

export async function getCoachSessionData(
  studyId: string,
  studentId: string | null,
  requestedChapterId: string | null,
) {
  if (!isUuid(studyId)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) {
    throw new Error(`Could not validate your session: ${authError.message}`);
  }
  if (!user) notFound();

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    throw new Error(`Could not load your profile: ${profileError.message}`);
  }
  if (profile?.role !== "coach") notFound();

  const { data: study, error: studyError } = await supabase
    .from("studies")
    .select("id,title")
    .eq("id", studyId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (studyError) {
    throw new Error(`Could not load the study: ${studyError.message}`);
  }
  if (!study) notFound();

  const { data: chapters, error: chaptersError } = await supabase
    .from("chapters")
    .select("id,title,position,pgn,orientation,updated_at")
    .eq("study_id", study.id)
    .order("position")
    .order("created_at");
  if (chaptersError) {
    throw new Error(`Could not load study chapters: ${chaptersError.message}`);
  }

  let studentName: string | null = null;
  if (studentId !== null) {
    if (!isUuid(studentId)) notFound();
    const [
      { data: student, error: studentError },
      { data: assignment, error: assignmentError },
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("id,full_name")
        .eq("id", studentId)
        .eq("role", "student")
        .maybeSingle(),
      supabase
        .from("assignments")
        .select("study_id")
        .eq("study_id", study.id)
        .eq("student_id", studentId)
        .maybeSingle(),
    ]);
    if (studentError) {
      throw new Error(`Could not load the student: ${studentError.message}`);
    }
    if (assignmentError) {
      throw new Error(
        `Could not verify the study assignment: ${assignmentError.message}`,
      );
    }
    if (!student || !assignment) notFound();
    studentName = student.full_name;
  }

  if (requestedChapterId && !isUuid(requestedChapterId)) notFound();
  const activeChapter = requestedChapterId
    ? chapters.find((chapter) => chapter.id === requestedChapterId)
    : (chapters[0] ?? null);
  if (requestedChapterId && !activeChapter) notFound();

  let noteQuery = supabase
    .from("session_notes")
    .select("body")
    .eq("coach_id", user.id)
    .eq("study_id", study.id);
  noteQuery =
    studentId !== null
      ? noteQuery.eq("student_id", studentId)
      : noteQuery.is("student_id", null);
  const { data: note, error: noteError } = await noteQuery.maybeSingle();
  if (noteError) {
    throw new Error(
      `Could not load private session notes: ${noteError.message}`,
    );
  }

  return {
    study,
    studentId,
    studentName,
    chapters,
    activeChapter,
    notes: note?.body ?? "",
  };
}
