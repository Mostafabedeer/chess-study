import "server-only";
import { notFound } from "next/navigation";
import { requireCoach, isUuid } from "@/src/lib/data/studies";
import { LIVE_SESSION_IDLE_MS } from "@/src/lib/live/types";

export interface CoachLiveSessionSummary {
  id: string;
  studyId: string;
  chapterId: string | null;
  studentId: string;
  studentName: string;
  studyTitle: string;
  startedAt: string;
}

export async function getCoachActiveLiveSession(): Promise<CoachLiveSessionSummary | null> {
  const { supabase, user } = await requireCoach();
  const now = new Date();
  const idleCutoff = new Date(now.getTime() - LIVE_SESSION_IDLE_MS).toISOString();
  const { error: expireError } = await supabase
    .from("live_sessions")
    .update({
      status: "ended",
      ended_at: now.toISOString(),
      student_control: false,
    })
    .eq("coach_id", user.id)
    .eq("status", "active")
    .lt("updated_at", idleCutoff);
  if (expireError) {
    throw new Error(`Could not expire an idle live session: ${expireError.message}`);
  }
  const { data: session, error } = await supabase
    .from("live_sessions")
    .select("id,study_id,chapter_id,student_id,started_at")
    .eq("coach_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load the active live session: ${error.message}`);
  }
  if (!session?.study_id) return null;

  const [studentResult, studyResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", session.student_id)
      .eq("role", "student")
      .maybeSingle(),
    supabase
      .from("studies")
      .select("title")
      .eq("id", session.study_id)
      .eq("owner_id", user.id)
      .maybeSingle(),
  ]);

  if (studentResult.error) {
    throw new Error(`Could not load the live-session student: ${studentResult.error.message}`);
  }
  if (studyResult.error) {
    throw new Error(`Could not load the live-session study: ${studyResult.error.message}`);
  }
  if (!studentResult.data || !studyResult.data) return null;

  return {
    id: session.id,
    studyId: session.study_id,
    chapterId: session.chapter_id,
    studentId: session.student_id,
    studentName: studentResult.data.full_name?.trim() || "Student",
    studyTitle: studyResult.data.title,
    startedAt: session.started_at,
  };
}

export async function requireCoachLiveSession(
  sessionId: string,
  studyId: string,
  studentId: string | null,
) {
  if (!isUuid(sessionId)) notFound();
  const { supabase, user } = await requireCoach();
  const { data: session, error } = await supabase
    .from("live_sessions")
    .select("id,study_id,chapter_id,student_id,started_at,sharing")
    .eq("id", sessionId)
    .eq("coach_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not verify the live session: ${error.message}`);
  }
  if (
    !session ||
    session.study_id !== studyId ||
    session.student_id !== studentId
  ) {
    notFound();
  }
  return session;
}