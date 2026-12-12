import "server-only";
import { getCoachNewCommentCount, loadCoachStudentComments } from "@/src/lib/data/comments";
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
  let sessionStudents: { id: string; full_name: string | null }[] = [];
  if (latestStudy) {
    const [chapterResult, assignmentsResult] = await Promise.all([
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
    ]);
    if (chapterResult.error) {
      throw new Error(`Could not load the most recently updated chapter: ${chapterResult.error.message}`);
    }
    if (assignmentsResult.error) {
      throw new Error(`Could not load the latest study's students: ${assignmentsResult.error.message}`);
    }
    latestChapter = chapterResult.data;
    if (assignmentsResult.data.length > 0) {
      const { data: assignedStudents, error: assignedStudentsError } = await supabase
        .from("profiles")
        .select("id,full_name")
        .eq("role", "student")
        .in("id", assignmentsResult.data.map((assignment) => assignment.student_id))
        .order("full_name");
      if (assignedStudentsError) {
        throw new Error(`Could not load assigned students: ${assignedStudentsError.message}`);
      }
      sessionStudents = assignedStudents;
    }
  }

  return {
    studyCount: studyCount ?? 0,
    studentCount: studentCount ?? 0,
    gamesCount: gamesCount ?? 0,
    newCommentCount,
    recentComments: comments
      .filter((comment) => comment.reply === null)
      .slice(0, 5),
    latestStudy,
    latestChapter,
    sessionStudents,
  };
}
