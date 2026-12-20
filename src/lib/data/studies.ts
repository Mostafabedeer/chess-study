import "server-only";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import type { Database, Tables } from "@/src/types/database.types";
import { createClient } from "@/supabase/server";
import type { Profile } from "@/src/lib/auth/profile";

type Category = Tables<"categories">;
type Study = Tables<"studies">;
type Chapter = Tables<"chapters">;

export interface StudyCard extends Pick<
  Study,
  "id" | "title" | "category_id" | "updated_at" | "kind" | "lesson_student_id"
> {
  categoryName: string | null;
  chapterCount: number;
  studentCount: number;
  studentName: string | null;
}

export interface StudyEditorData {
  study: Study;
  chapters: Chapter[];
  categories: Category[];
  studyOptions: Pick<Study, "id" | "title">[];
  students: Pick<Profile, "id" | "full_name">[];
  assignedStudentIds: string[];
}

export async function requireCoach(): Promise<{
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
  if (profile.role !== "coach") redirect("/my-studies");

  return { supabase, user, profile };
}

export async function getStudiesPageData(categoryId?: string | null) {
  const { supabase } = await requireCoach();
  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("*")
    .order("position")
    .order("name");

  if (categoriesError) {
    throw new Error(`Could not load categories: ${categoriesError.message}`);
  }

  let studiesQuery = supabase
    .from("studies")
    .select("id,title,category_id,updated_at,kind,lesson_student_id")
    .order("updated_at", { ascending: false });

  if (categoryId) studiesQuery = studiesQuery.eq("category_id", categoryId);

  const { data: studies, error: studiesError } = await studiesQuery;
  if (studiesError) {
    throw new Error(`Could not load studies: ${studiesError.message}`);
  }

  const lessonStudentIds = [
    ...new Set(
      studies
        .filter((study) => study.kind === "lessons" && study.lesson_student_id)
        .map((study) => study.lesson_student_id as string),
    ),
  ];
  let lessonStudents: { id: string; full_name: string | null }[] = [];
  if (lessonStudentIds.length > 0) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id,full_name")
      .in("id", lessonStudentIds)
      .eq("role", "student");
    if (error) throw new Error(`Could not load Lessons students: ${error.message}`);
    lessonStudents = data;
  }

  const chapterCounts = new Map<string, number>();
  const assignmentCounts = new Map<string, number>();
  if (studies.length > 0) {
    const studyIds = studies.map((study) => study.id);
    const [
      { data: chapters, error: chaptersError },
      { data: assignments, error: assignmentsError },
    ] = await Promise.all([
      supabase.from("chapters").select("study_id").in("study_id", studyIds),
      supabase.from("assignments").select("study_id").in("study_id", studyIds),
    ]);

    if (chaptersError) {
      throw new Error(`Could not count chapters: ${chaptersError.message}`);
    }
    if (assignmentsError) {
      throw new Error(
        `Could not count assigned students: ${assignmentsError.message}`,
      );
    }

    for (const chapter of chapters) {
      chapterCounts.set(
        chapter.study_id,
        (chapterCounts.get(chapter.study_id) ?? 0) + 1,
      );
    }
    for (const assignment of assignments) {
      assignmentCounts.set(
        assignment.study_id,
        (assignmentCounts.get(assignment.study_id) ?? 0) + 1,
      );
    }
  }

  const categoriesById = new Map(
    categories.map((item) => [item.id, item.name]),
  );
  const studentsById = new Map(
    lessonStudents.map((student) => [student.id, student.full_name]),
  );
  const cards: StudyCard[] = studies.map((study) => ({
    ...study,
    categoryName: study.category_id
      ? (categoriesById.get(study.category_id) ?? null)
      : null,
    chapterCount: chapterCounts.get(study.id) ?? 0,
    studentCount: assignmentCounts.get(study.id) ?? 0,
    studentName: study.lesson_student_id
      ? studentsById.get(study.lesson_student_id) ?? null
      : null,
  }));

  return { categories, studies: cards };
}

export async function getStudyChapterData(studyId: string): Promise<{
  study: Pick<Study, "id" | "title">;
  chapters: Chapter[];
  students: Pick<Profile, "id" | "full_name">[];
  assignedStudentIds: string[];
} | null> {
  const { supabase } = await requireCoach();
  const [
    { data: study, error: studyError },
    { data: chapters, error: chaptersError },
    { data: students, error: studentsError },
    { data: assignments, error: assignmentsError },
  ] = await Promise.all([
    supabase.from("studies").select("id,title").eq("id", studyId).maybeSingle(),
    supabase
      .from("chapters")
      .select("*")
      .eq("study_id", studyId)
      .order("position")
      .order("created_at"),
    supabase
      .from("profiles")
      .select("id,full_name")
      .eq("role", "student")
      .order("full_name"),
    supabase.from("assignments").select("student_id").eq("study_id", studyId),
  ]);

  if (studyError) {
    throw new Error(`Could not load study: ${studyError.message}`);
  }
  if (chaptersError) {
    throw new Error(`Could not load study chapters: ${chaptersError.message}`);
  }
  if (studentsError) {
    throw new Error(`Could not load students: ${studentsError.message}`);
  }
  if (assignmentsError) {
    throw new Error(
      `Could not load study assignments: ${assignmentsError.message}`,
    );
  }
  if (!study) return null;

  return {
    study,
    chapters,
    students,
    assignedStudentIds: assignments.map((assignment) => assignment.student_id),
  };
}

export async function getStudyEditorData(
  studyId: string,
): Promise<StudyEditorData | null> {
  const { supabase } = await requireCoach();
  const { data: study, error: studyError } = await supabase
    .from("studies")
    .select("*")
    .eq("id", studyId)
    .maybeSingle();

  if (studyError) {
    throw new Error(`Could not load study: ${studyError.message}`);
  }
  if (!study) return null;

  const [
    { data: chapters, error: chaptersError },
    { data: categories, error: categoriesError },
    { data: students, error: studentsError },
    { data: assignments, error: assignmentsError },
    { data: studyOptions, error: studyOptionsError },
  ] = await Promise.all([
    supabase
      .from("chapters")
      .select("*")
      .eq("study_id", study.id)
      .order("position")
      .order("created_at"),
    supabase.from("categories").select("*").order("position").order("name"),
    supabase
      .from("profiles")
      .select("id,full_name")
      .eq("role", "student")
      .order("full_name"),
    supabase.from("assignments").select("student_id").eq("study_id", study.id),
    supabase.from("studies").select("id,title").order("title"),
  ]);

  if (chaptersError) {
    throw new Error(`Could not load chapters: ${chaptersError.message}`);
  }
  if (categoriesError) {
    throw new Error(`Could not load categories: ${categoriesError.message}`);
  }
  if (studentsError) {
    throw new Error(`Could not load students: ${studentsError.message}`);
  }
  if (assignmentsError) {
    throw new Error(
      `Could not load study assignments: ${assignmentsError.message}`,
    );
  }
  if (studyOptionsError) {
    throw new Error(`Could not load study list: ${studyOptionsError.message}`);
  }

  return {
    study,
    chapters,
    categories,
    studyOptions,
    students,
    assignedStudentIds: assignments.map((assignment) => assignment.student_id),
  };
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function validateText(
  formData: FormData,
  fieldName: string,
  label: string,
  maxLength: number,
  required = true,
): { value: string; error?: string } {
  const fieldValue = formData.get(fieldName);
  if (fieldValue !== null && typeof fieldValue !== "string") {
    return { value: "", error: `${label} is invalid.` };
  }
  const value = fieldValue?.trim() ?? "";
  if (required && !value) return { value, error: `${label} is required.` };
  if (value.length > maxLength) {
    return {
      value,
      error: `${label} must be ${maxLength} characters or fewer.`,
    };
  }
  return { value };
}

export function isValidOrientation(value: string): value is "white" | "black" {
  return value === "white" || value === "black";
}

export type CategoryRow = Category;
export type ChapterRow = Chapter;
export type { Database };
