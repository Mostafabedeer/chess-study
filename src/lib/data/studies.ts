import "server-only";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import type { Database, Tables } from "@/src/types/database.types";
import { createClient } from "@/src/lib/supabase/server";
import type { Profile } from "@/src/lib/auth/profile";

type Category = Tables<"categories">;
type Study = Tables<"studies">;
type Chapter = Tables<"chapters">;

export interface StudyCard extends Pick<
  Study,
  "id" | "title" | "category_id" | "updated_at"
> {
  categoryName: string | null;
  chapterCount: number;
}

export interface StudyEditorData {
  study: Study;
  chapters: Chapter[];
  categories: Category[];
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
    .select("id,title,category_id,updated_at")
    .order("updated_at", { ascending: false });

  if (categoryId) studiesQuery = studiesQuery.eq("category_id", categoryId);

  const { data: studies, error: studiesError } = await studiesQuery;
  if (studiesError) {
    throw new Error(`Could not load studies: ${studiesError.message}`);
  }

  const chapterCounts = new Map<string, number>();
  if (studies.length > 0) {
    const { data: chapters, error: chaptersError } = await supabase
      .from("chapters")
      .select("study_id")
      .in(
        "study_id",
        studies.map((study) => study.id),
      );

    if (chaptersError) {
      throw new Error(`Could not count chapters: ${chaptersError.message}`);
    }

    for (const chapter of chapters) {
      chapterCounts.set(
        chapter.study_id,
        (chapterCounts.get(chapter.study_id) ?? 0) + 1,
      );
    }
  }

  const categoriesById = new Map(categories.map((item) => [item.id, item.name]));
  const cards: StudyCard[] = studies.map((study) => ({
    ...study,
    categoryName: study.category_id
      ? (categoriesById.get(study.category_id) ?? null)
      : null,
    chapterCount: chapterCounts.get(study.id) ?? 0,
  }));

  return { categories, studies: cards };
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

  const [{ data: chapters, error: chaptersError }, { data: categories, error: categoriesError }] =
    await Promise.all([
      supabase
        .from("chapters")
        .select("*")
        .eq("study_id", study.id)
        .order("position")
        .order("created_at"),
      supabase
        .from("categories")
        .select("*")
        .order("position")
        .order("name"),
    ]);

  if (chaptersError) {
    throw new Error(`Could not load chapters: ${chaptersError.message}`);
  }
  if (categoriesError) {
    throw new Error(`Could not load categories: ${categoriesError.message}`);
  }

  return { study, chapters, categories };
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
  const value = String(formData.get(fieldName) ?? "").trim();
  if (required && !value) return { value, error: `${label} is required.` };
  if (value.length > maxLength) {
    return { value, error: `${label} must be ${maxLength} characters or fewer.` };
  }
  return { value };
}

export function isValidOrientation(value: string): value is "white" | "black" {
  return value === "white" || value === "black";
}

export type CategoryRow = Category;
export type ChapterRow = Chapter;
export type { Database };
