import "server-only";
import { getCoachNewCommentCount, loadCoachStudentComments } from "@/src/lib/data/comments";
import { getCoachHomeworkDashboardSummary } from "@/src/lib/data/homework";
import { requireCoach } from "@/src/lib/data/studies";

export async function getCoachDashboardPageData() {
  const { supabase, user } = await requireCoach();
  const [
    { count: studyCount, error: studiesError },
    { count: studentCount, error: studentsError },
    { count: gamesCount, error: gamesError },
    { data: latestStudy, error: latestStudyError },
    comments,
    newCommentCount,
    homeworkSummary,
  ] = await Promise.all([
    supabase.from("studies").select("id", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student"),
    supabase.from("games").select("id", { count: "exact", head: true }),
    supabase
      .from("studies")
      .select("id,title")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    loadCoachStudentComments(supabase, user.id),
    getCoachNewCommentCount(supabase, user.id),
    getCoachHomeworkDashboardSummary(supabase, user.id),
  ]);

  if (studiesError) {
    throw new Error(`Could not count studies: ${studiesError.message}`);
  }
  if (studentsError) {
    throw new Error(`Could not count students: ${studentsError.message}`);
  }
  if (gamesError) {
    throw new Error(`Could not count games: ${gamesError.message}`);
  }
  if (latestStudyError) {
    throw new Error(`Could not load the most recently updated study: ${latestStudyError.message}`);
  }

  let latestChapter: { id: string; title: string } | null = null;
  let sessionStudents: {
    id: string;
    full_name: string | null;
    lastSessionAt: string | null;
    assigned: boolean;
  }[] = [];
  if (latestStudy) {
    const [chapterResult, assignmentsResult, studentsResult, sessionsResult] = await Promise.all([
      supabase
        .from("chapters")
        .select("id,title")
        .eq("study_id", latestStudy.id)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("assignments")
        .select("student_id")
        .eq("study_id", latestStudy.id),
      supabase
        .from("profiles")
        .select("id,full_name")
        .eq("role", "student")
        .order("full_name"),
      supabase
        .from("live_sessions")
        .select("student_id,started_at")
        .eq("coach_id", user.id)
        .order("started_at", { ascending: false }),
    ]);
    if (chapterResult.error) {
      throw new Error(`Could not load the most recently updated chapter: ${chapterResult.error.message}`);
    }
    if (assignmentsResult.error) {
      throw new Error(`Could not load the latest study's students: ${assignmentsResult.error.message}`);
    }
    if (studentsResult.error) {
      throw new Error(`Could not load students: ${studentsResult.error.message}`);
    }
    if (sessionsResult.error) {
      throw new Error(`Could not load student session history: ${sessionsResult.error.message}`);
    }
    latestChapter = chapterResult.data;
    const assignedStudentIds = new Set(
      assignmentsResult.data.map((assignment) => assignment.student_id),
    );
    const lastSessionByStudent = new Map<string, string>();
    for (const session of sessionsResult.data) {
      if (!lastSessionByStudent.has(session.student_id)) {
        lastSessionByStudent.set(session.student_id, session.started_at);
      }
    }
    sessionStudents = studentsResult.data.map((student) => ({
      ...student,
      lastSessionAt: lastSessionByStudent.get(student.id) ?? null,
      assigned: assignedStudentIds.has(student.id),
    }));
  }

  return {
    studyCount: studyCount ?? 0,
    studentCount: studentCount ?? 0,
    gamesCount: gamesCount ?? 0,
    newCommentCount,
    homeworkSummary,
    recentComments: comments
      .filter((comment) => comment.reply === null)
      .slice(0, 5),
    latestStudy,
    latestChapter,
    sessionStudents,
  };
}
