import "server-only";
import { requireCoach, type Database } from "@/src/lib/data/studies";
import { requireStudent } from "@/src/lib/data/students";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface CoachStudentComment {
  id: string;
  chapterId: string;
  chapterTitle: string;
  studyId: string;
  studyTitle: string;
  studentName: string;
  ply: number | null;
  san: string | null;
  fen: string | null;
  body: string;
  createdAt: string;
  reply: { body: string; createdAt: string } | null;
}

type CommentClient = SupabaseClient<Database>;

export async function getStudentChapterComments(chapterId: string) {
  const { supabase, user } = await requireStudent();
  const { data: comments, error } = await supabase
    .from("comments")
    .select("id,chapter_id,author_id,parent_id,ply,san,fen,body,created_at")
    .eq("chapter_id", chapterId)
    .order("created_at");

  if (error) {
    throw new Error(`Could not load comments: ${error.message}`);
  }

  return {
    studentId: user.id,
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

export async function loadCoachStudentComments(
  supabase: CommentClient,
  coachId: string,
): Promise<CoachStudentComment[]> {
  const { data: students, error: studentsError } = await supabase
    .from("profiles")
    .select("id,full_name")
    .eq("role", "student");
  if (studentsError) {
    throw new Error(`Could not load students: ${studentsError.message}`);
  }
  if (students.length === 0) return [];

  const studentById = new Map(
    students.map((student) => [student.id, student.full_name]),
  );
  const { data: roots, error: rootsError } = await supabase
    .from("comments")
    .select("id,chapter_id,author_id,ply,san,fen,body,created_at")
    .is("parent_id", null)
    .in("author_id", students.map((student) => student.id))
    .order("created_at", { ascending: false });
  if (rootsError) {
    throw new Error(`Could not load student comments: ${rootsError.message}`);
  }
  if (roots.length === 0) return [];

  const rootIds = roots.map((comment) => comment.id);
  const chapterIds = [...new Set(roots.map((comment) => comment.chapter_id))];
  const [
    { data: chapters, error: chaptersError },
    { data: replies, error: repliesError },
  ] = await Promise.all([
    supabase
      .from("chapters")
      .select("id,title,study_id")
      .in("id", chapterIds),
    supabase
      .from("comments")
      .select("id,parent_id,body,created_at")
      .eq("author_id", coachId)
      .in("parent_id", rootIds)
      .order("created_at"),
  ]);
  if (chaptersError) {
    throw new Error(`Could not load comment chapters: ${chaptersError.message}`);
  }
  if (repliesError) {
    throw new Error(`Could not load coach replies: ${repliesError.message}`);
  }

  const chapterById = new Map(chapters.map((chapter) => [chapter.id, chapter]));
  const studyIds = [...new Set(chapters.map((chapter) => chapter.study_id))];
  const { data: studies, error: studiesError } = await supabase
    .from("studies")
    .select("id,title")
    .in("id", studyIds);
  if (studiesError) {
    throw new Error(`Could not load comment studies: ${studiesError.message}`);
  }
  const studyById = new Map(studies.map((study) => [study.id, study]));
  const latestReplyByRoot = new Map<
    string,
    { body: string; createdAt: string }
  >();
  for (const reply of replies) {
    if (reply.parent_id) {
      latestReplyByRoot.set(reply.parent_id, {
        body: reply.body,
        createdAt: reply.created_at,
      });
    }
  }

  return roots.map((root) => {
    const chapter = chapterById.get(root.chapter_id);
    if (!chapter) throw new Error(`Chapter ${root.chapter_id} was not found.`);
    const study = studyById.get(chapter.study_id);
    if (!study) throw new Error(`Study ${chapter.study_id} was not found.`);
    const studentName = studentById.get(root.author_id);
    if (studentName === undefined) {
      throw new Error(`Student ${root.author_id} was not found.`);
    }

    return {
      id: root.id,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      studyId: study.id,
      studyTitle: study.title,
      studentName: studentName ?? "Student",
      ply: root.ply,
      san: root.san,
      fen: root.fen,
      body: root.body,
      createdAt: root.created_at,
      reply: latestReplyByRoot.get(root.id) ?? null,
    };
  });
}

export async function getCoachCommentsPageData(tab: "new" | "answered") {
  const { supabase, user } = await requireCoach();
  const comments = await loadCoachStudentComments(supabase, user.id);
  return comments.filter((comment) =>
    tab === "new" ? comment.reply === null : comment.reply !== null,
  );
}

export async function getCoachNewCommentCount(
  supabase: CommentClient,
  coachId: string,
): Promise<number> {
  const { data: students, error: studentsError } = await supabase
    .from("profiles")
    .select("id")
    .eq("role", "student");
  if (studentsError) {
    throw new Error(`Could not count students: ${studentsError.message}`);
  }
  if (students.length === 0) return 0;

  const { data: roots, error: rootsError } = await supabase
    .from("comments")
    .select("id")
    .is("parent_id", null)
    .in("author_id", students.map((student) => student.id));
  if (rootsError) {
    throw new Error(`Could not count student comments: ${rootsError.message}`);
  }
  if (roots.length === 0) return 0;

  const { data: replies, error: repliesError } = await supabase
    .from("comments")
    .select("parent_id")
    .eq("author_id", coachId)
    .in(
      "parent_id",
      roots.map((root) => root.id),
    );
  if (repliesError) {
    throw new Error(`Could not count coach replies: ${repliesError.message}`);
  }

  const answeredIds = new Set(
    replies
      .map((reply) => reply.parent_id)
      .filter((parentId): parentId is string => parentId !== null),
  );
  return roots.filter((root) => !answeredIds.has(root.id)).length;
}
