import "server-only";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/supabase/server";
import type { Profile } from "@/src/lib/auth/profile";
import { requireCoach } from "@/src/lib/data/studies";
import type { Tables } from "@/src/types/database.types";

type Study = Tables<"studies">;
type Category = Tables<"categories">;
type Chapter = Tables<"chapters">;
type Invite = Tables<"invites">;

export async function requireStudent(): Promise<{
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: User;
  profile: Profile;
}> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(`Could not validate your session: ${authError.message}`);
  }
  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(`Could not load your profile: ${profileError.message}`);
  }
  if (!profile) redirect("/login");
  if (profile.role !== "student") redirect("/dashboard");

  return { supabase, user, profile };
}

export interface CoachStudent {
  id: string;
  full_name: string | null;
}

export interface CoachStudyAssignment {
  id: string;
  title: string;
  chapterId: string | null;
  categoryName: string | null;
  assigned: boolean;
  lastViewedAt: string | null;
}

export async function getCoachStudentsPageData(studentId?: string | null) {
  const { supabase, user } = await requireCoach();
  const [
    { data: students, error: studentsError },
    { data: invites, error: invitesError },
    { data: studies, error: studiesError },
    { data: categories, error: categoriesError },
    { data: sessions, error: sessionsError },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,full_name")
      .eq("role", "student")
      .order("full_name"),
    supabase
      .from("invites")
      .select("id,email,full_name,token,created_at,expires_at")
      .is("accepted_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }),
    supabase
      .from("studies")
      .select("id,title,category_id,updated_at")
      .order("updated_at", { ascending: false }),
    supabase.from("categories").select("id,name"),
    supabase
      .from("live_sessions")
      .select("student_id,started_at")
      .eq("coach_id", user.id)
      .order("started_at", { ascending: false }),
  ]);

  if (studentsError) {
    throw new Error(`Could not load students: ${studentsError.message}`);
  }
  if (invitesError) {
    throw new Error(`Could not load invitations: ${invitesError.message}`);
  }
  if (studiesError) {
    throw new Error(`Could not load studies: ${studiesError.message}`);
  }
  if (categoriesError) {
    throw new Error(`Could not load categories: ${categoriesError.message}`);
  }
  if (sessionsError) {
    throw new Error(`Could not load student session history: ${sessionsError.message}`);
  }

  const lastSessionByStudent = new Map<string, string>();
  for (const session of sessions) {
    if (!lastSessionByStudent.has(session.student_id)) {
      lastSessionByStudent.set(session.student_id, session.started_at);
    }
  }
  const studentsWithLastSession = students.map((student) => ({
    ...student,
    lastSessionAt: lastSessionByStudent.get(student.id) ?? null,
  }));
  const selectedStudent =
    studentsWithLastSession.find((student) => student.id === studentId) ??
    studentsWithLastSession[0] ??
    null;
  let assignments: { study_id: string; last_viewed_at: string | null }[] = [];

  if (selectedStudent) {
    const result = await supabase
      .from("assignments")
      .select("study_id,last_viewed_at")
      .eq("student_id", selectedStudent.id);

    if (result.error) {
      throw new Error(
        `Could not load student assignments: ${result.error.message}`,
      );
    }
    assignments = result.data;
  }

  const assignmentByStudy = new Map(
    assignments.map((assignment) => [assignment.study_id, assignment]),
  );
  const firstChapterByStudy = new Map<string, string>();
  if (studies.length > 0) {
    const { data: chapters, error: chaptersError } = await supabase
      .from("chapters")
      .select("id,study_id")
      .in("study_id", studies.map((study) => study.id))
      .order("position")
      .order("created_at");
    if (chaptersError) {
      throw new Error(`Could not load study chapters: ${chaptersError.message}`);
    }
    for (const chapter of chapters) {
      if (!firstChapterByStudy.has(chapter.study_id)) {
        firstChapterByStudy.set(chapter.study_id, chapter.id);
      }
    }
  }
  const categoryById = new Map(
    categories.map((category) => [category.id, category.name]),
  );
  const studyAssignments: CoachStudyAssignment[] = studies.map((study) => {
    const assignment = assignmentByStudy.get(study.id);
    return {
      id: study.id,
      title: study.title,
      chapterId: firstChapterByStudy.get(study.id) ?? null,
      categoryName: study.category_id
        ? (categoryById.get(study.category_id) ?? null)
        : null,
      assigned: Boolean(assignment),
      lastViewedAt: assignment?.last_viewed_at ?? null,
    };
  });

  return {
    students: studentsWithLastSession,
    invites: invites as Pick<
      Invite,
      "id" | "email" | "full_name" | "token" | "created_at" | "expires_at"
    >[],
    selectedStudent,
    studies: studyAssignments,
  };
}

export interface StudentStudyCard {
  id: string;
  title: string;
  kind: string;
  categoryId: string | null;
  categoryName: string | null;
  updatedAt: string;
  chapterCount: number;
  lastViewedAt: string | null;
}

export async function getStudentStudiesPageData() {
  const { supabase, user, profile } = await requireStudent();
  const { data: assignments, error: assignmentsError } = await supabase
    .from("assignments")
    .select("study_id,last_viewed_at")
    .eq("student_id", user.id);

  if (assignmentsError) {
    throw new Error(
      `Could not load assigned studies: ${assignmentsError.message}`,
    );
  }
  if (assignments.length === 0) {
    return {
      studentName: profile.full_name?.trim() || "Student",
      studies: [] as StudentStudyCard[],
      categories: [] as Category[],
    };
  }

  const studyIds = assignments.map((assignment) => assignment.study_id);
  const [
    { data: studies, error: studiesError },
    { data: chapters, error: chaptersError },
    { data: categories, error: categoriesError },
  ] = await Promise.all([
    supabase
      .from("studies")
      .select("id,title,category_id,updated_at,kind")
      .in("id", studyIds)
      .order("updated_at", { ascending: false }),
    supabase.from("chapters").select("study_id").in("study_id", studyIds),
    supabase.from("categories").select("*").order("position").order("name"),
  ]);

  if (studiesError) {
    throw new Error(`Could not load studies: ${studiesError.message}`);
  }
  if (chaptersError) {
    throw new Error(`Could not count chapters: ${chaptersError.message}`);
  }
  if (categoriesError) {
    throw new Error(`Could not load categories: ${categoriesError.message}`);
  }

  const assignmentByStudy = new Map(
    assignments.map((assignment) => [
      assignment.study_id,
      assignment.last_viewed_at,
    ]),
  );
  const chapterCounts = new Map<string, number>();
  for (const chapter of chapters) {
    chapterCounts.set(
      chapter.study_id,
      (chapterCounts.get(chapter.study_id) ?? 0) + 1,
    );
  }

  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  );
  const studentStudies: StudentStudyCard[] = studies.map((study) => {
    const category = study.category_id
      ? categoryById.get(study.category_id)
      : undefined;
    return {
      id: study.id,
      title: study.kind === "lessons" ? "Lessons" : study.title,
      kind: study.kind,
      categoryId: study.kind === "lessons" ? null : study.category_id,
      categoryName: study.kind === "lessons" ? null : category?.name ?? null,
      updatedAt: study.updated_at,
      chapterCount: chapterCounts.get(study.id) ?? 0,
      lastViewedAt: assignmentByStudy.get(study.id) ?? null,
    };
  });

  const usedCategoryIds = new Set(
    studentStudies
      .filter((study) => study.kind !== "lessons")
      .map((study) => study.categoryId)
      .filter((categoryId): categoryId is string => categoryId !== null),
  );

  return {
    studentName: profile.full_name?.trim() || "Student",
    studies: studentStudies,
    categories: categories.filter(
      (category) =>
        usedCategoryIds.has(category.id) &&
        category.name.trim().toLowerCase() !== "lessons",
    ),
  };
}

export async function getStudentStudyData(studyId: string): Promise<{
  studentId: string;
  study: Pick<Study, "id" | "title">;
  chapters: Pick<
    Chapter,
    "id" | "title" | "position" | "pgn" | "orientation"
  >[];
} | null> {
  const { supabase, user } = await requireStudent();
  const { data: study, error: studyError } = await supabase
    .from("studies")
    .select("id,title,kind")
    .eq("id", studyId)
    .maybeSingle();

  if (studyError) {
    throw new Error(`Could not load study: ${studyError.message}`);
  }
  if (!study) return null;

  const { error: viewedError } = await supabase.rpc("mark_study_viewed", {
    p_study: study.id,
  });
  if (viewedError) {
    throw new Error(`Could not record study view: ${viewedError.message}`);
  }

  const { data: chapters, error: chaptersError } = await supabase
    .from("chapters")
    .select("id,title,position,pgn,orientation")
    .eq("study_id", study.id)
    .order("position")
    .order("created_at");

  if (chaptersError) {
    throw new Error(`Could not load study chapters: ${chaptersError.message}`);
  }

  return {
    studentId: user.id,
    study: {
      id: study.id,
      title: study.kind === "lessons" ? "Lessons" : study.title,
    },
    chapters,
  };
}

export async function getStudentStudyChapterSelectionData(
  studyId: string,
): Promise<{
  study: Pick<Study, "id" | "title">;
  chapters: Pick<Chapter, "id" | "title" | "position" | "pgn">[];
} | null> {
  const { supabase } = await requireStudent();
  const { data: study, error: studyError } = await supabase
    .from("studies")
    .select("id,title,kind")
    .eq("id", studyId)
    .maybeSingle();

  if (studyError) {
    throw new Error(`Could not load study: ${studyError.message}`);
  }
  if (!study) return null;

  const { data: chapters, error: chaptersError } = await supabase
    .from("chapters")
    .select("id,title,position,pgn")
    .eq("study_id", study.id)
    .order("position")
    .order("created_at");

  if (chaptersError) {
    throw new Error(`Could not load study chapters: ${chaptersError.message}`);
  }

  return {
    study: {
      id: study.id,
      title: study.kind === "lessons" ? "Lessons" : study.title,
    },
    chapters,
  };
}
