import "server-only";
import { requireStudent } from "@/src/lib/data/students";
import { LIVE_SESSION_IDLE_MS } from "@/src/lib/live/types";

export async function getStudentLiveSessionPageData(sessionId: string) {
  const { supabase, user, profile } = await requireStudent();
  const { data: session, error: sessionError } = await supabase
    .from("live_sessions")
    .select(
      "id,coach_id,student_id,study_id,chapter_id,status,sharing,state,started_at,updated_at,student_control",
    )
    .eq("id", sessionId)
    .eq("student_id", user.id)
    .maybeSingle();

  if (sessionError) {
    throw new Error(`Could not load the live session: ${sessionError.message}`);
  }
  if (!session?.study_id) return null;

  const state =
    session.state && typeof session.state === "object" && !Array.isArray(session.state)
      ? { ...session.state, studentControl: session.student_control && session.sharing }
      : session.state;

  const [studyResult, chaptersResult] = await Promise.all([
    supabase
      .from("studies")
      .select("id,title")
      .eq("id", session.study_id)
      .maybeSingle(),
    supabase
      .from("chapters")
      .select("id,title,position,pgn,orientation")
      .eq("study_id", session.study_id)
      .order("position")
      .order("created_at"),
  ]);

  if (studyResult.error) {
    throw new Error(`Could not load the live study: ${studyResult.error.message}`);
  }
  if (chaptersResult.error) {
    throw new Error(`Could not load the live chapters: ${chaptersResult.error.message}`);
  }
  if (!studyResult.data) return null;

  const idle = Date.now() - Date.parse(session.updated_at) >= LIVE_SESSION_IDLE_MS;
  const ended = session.status !== "active" || idle;
  let coachName = "Your coach";
  if (!ended) {
    const { data: coach, error: coachError } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", session.coach_id)
      .eq("role", "coach")
      .maybeSingle();
    if (coachError) {
      throw new Error(`Could not load the coach name: ${coachError.message}`);
    }
    coachName = coach?.full_name?.trim() || coachName;
  }

  const chapterIds = chaptersResult.data.map((chapter) => chapter.id);
  let comments: {
    id: string;
    chapter_id: string;
    author_id: string;
    parent_id: string | null;
    ply: number | null;
    san: string | null;
    fen: string | null;
    body: string;
    created_at: string;
  }[] = [];

  if (chapterIds.length > 0) {
    const { data, error } = await supabase
      .from("comments")
      .select("id,chapter_id,author_id,parent_id,ply,san,fen,body,created_at")
      .in("chapter_id", chapterIds)
      .order("created_at");
    if (error) {
      throw new Error(`Could not load live-session comments: ${error.message}`);
    }
    comments = data;
  }

  return {
    studentId: user.id,
    studentName: profile.full_name?.trim() || "Student",
    session: {
      id: session.id,
      coachId: session.coach_id,
      chapterId: session.chapter_id,
      startedAt: session.started_at,
      updatedAt: session.updated_at,
      sharing: session.sharing,
      studentControl: session.student_control && session.sharing,
      state,
      ended,
    },
    coachName,
    study: studyResult.data,
    chapters: chaptersResult.data,
    comments: comments.map((comment) => ({
      id: comment.id,
      chapterId: comment.chapter_id,
      authorId: comment.author_id,
      parentId: comment.parent_id,
      ply: comment.ply,
      san: comment.san,
      fen: comment.fen,
      body: comment.body,
      createdAt: comment.created_at,
    })),
  };
}