"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  parsePgn,
  splitPgnGames,
  type PgnNode,
} from "@/src/lib/chess/pgn";
import { createPositionPgn, validatePositionFen } from "@/src/lib/chess/position";
import {
  isUuid,
  isValidOrientation,
  requireCoach,
  validateText,
  type CategoryRow,
  type ChapterRow,
} from "@/src/lib/data/studies";
import type { ActionState } from "@/src/lib/data/types";

const MAX_PGN_BYTES = 1_048_576;

export async function createStudyAction(
  _previousState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireCoach();
  const title = validateText(formData, "title", "Title", 120);
  const description = validateText(
    formData,
    "description",
    "Description",
    2000,
    false,
  );

  if (title.error) return { error: title.error };
  if (description.error) return { error: description.error };

  const categoryId = String(formData.get("categoryId") ?? "");
  if (!isUuid(categoryId)) return { error: "Choose a valid category." };
  const categoryError = await checkCategory(supabase, categoryId);
  if (categoryError) return { error: categoryError };

  const { data: study, error } = await supabase
    .from("studies")
    .insert({
      owner_id: user.id,
      title: title.value,
      description: description.value || null,
      category_id: categoryId,
    })
    .select("id")
    .single();

  if (error) return { error: `Could not create study: ${error.message}` };

  revalidateStudies(study.id);
  redirect(`/studies/${study.id}`);
}

export async function updateStudyDetailsAction(
  studyId: string,
  _previousState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  if (!isUuid(studyId)) return { error: "Invalid study." };
  const { supabase } = await requireCoach();
  const title = validateText(formData, "title", "Title", 120);
  const description = validateText(
    formData,
    "description",
    "Description",
    2000,
    false,
  );

  if (title.error) return { error: title.error };
  if (description.error) return { error: description.error };

  const { data: currentStudy, error: lookupError } = await supabase
    .from("studies")
    .select("kind")
    .eq("id", studyId)
    .maybeSingle();
  if (lookupError) {
    return { error: `Could not load study details: ${lookupError.message}` };
  }
  if (!currentStudy) {
    return { error: "Study not found or you do not have access." };
  }

  let categoryId: string | null = null;
  if (currentStudy.kind !== "lessons") {
    const requestedCategoryId = String(formData.get("categoryId") ?? "");
    if (!isUuid(requestedCategoryId)) {
      return { error: "Choose a valid category." };
    }
    const categoryError = await checkCategory(supabase, requestedCategoryId);
    if (categoryError) return { error: categoryError };
    categoryId = requestedCategoryId;
  }

  const { data: study, error } = await supabase
    .from("studies")
    .update({
      title: title.value,
      description: description.value || null,
      category_id: categoryId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", studyId)
    .select("id")
    .maybeSingle();

  if (error) return { error: `Could not save study details: ${error.message}` };
  if (!study) return { error: "Study not found or you do not have access." };

  revalidateStudies(studyId);
  return { message: "Study details saved." };
}

export async function deleteStudyAction(
  studyId: string,
  _previousState: ActionState | null,
  _formData: FormData,
): Promise<ActionState> {
  void _previousState;
  void _formData;
  if (!isUuid(studyId)) return { error: "Invalid study." };
  const { supabase, profile } = await requireCoach();
  if (profile.is_demo || isDemoMode()) {
    return { error: "Studies cannot be deleted in demo mode." };
  }

  const { data: study, error } = await supabase
    .from("studies")
    .delete()
    .eq("id", studyId)
    .select("id")
    .maybeSingle();

  if (error) return { error: `Could not delete study: ${error.message}` };
  if (!study) return { error: "Study could not be deleted or was not found." };

  revalidateStudies(studyId);
  redirect("/studies");
}

export async function createCategoryAction(
  _previousState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireCoach();
  const name = validateText(formData, "name", "Category name", 60);
  if (name.error) return { error: name.error };

  const { data: categories, error: listError } = await supabase
    .from("categories")
    .select("id,position")
    .order("position");
  if (listError) {
    return { error: `Could not load categories: ${listError.message}` };
  }

  const normalizationError = await normalizeCategoryPositions(
    supabase,
    categories,
  );
  if (normalizationError) return { error: normalizationError };

  const { error } = await supabase
    .from("categories")
    .insert({ name: name.value, position: categories.length + 1 });
  if (error) return { error: categoryMutationError(error.message, error.code) };

  revalidateStudies();
  return { message: "Category added." };
}

export async function renameCategoryAction(
  categoryId: string,
  _previousState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  if (!isUuid(categoryId)) return { error: "Invalid category." };
  const { supabase } = await requireCoach();
  const name = validateText(formData, "name", "Category name", 60);
  if (name.error) return { error: name.error };

  const { data: category, error } = await supabase
    .from("categories")
    .update({ name: name.value })
    .eq("id", categoryId)
    .select("id")
    .maybeSingle();

  if (error) return { error: categoryMutationError(error.message, error.code) };
  if (!category)
    return { error: "Category not found or you do not have access." };

  revalidateStudies();
  return { message: "Category renamed." };
}

export async function reorderCategoriesAction(
  categoryIds: string[],
): Promise<ActionState> {
  if (
    !Array.isArray(categoryIds) ||
    categoryIds.some((categoryId) => !isUuid(categoryId)) ||
    new Set(categoryIds).size !== categoryIds.length
  ) {
    return { error: "Invalid category reorder request." };
  }
  const { supabase } = await requireCoach();
  const { data: categories, error } = await supabase
    .from("categories")
    .select("id,position")
    .order("position")
    .order("name");

  if (error) return { error: `Could not load categories: ${error.message}` };

  const existingIds = new Set(categories.map((category) => category.id));
  if (
    categoryIds.length !== categories.length ||
    categoryIds.some((categoryId) => !existingIds.has(categoryId))
  ) {
    return { error: "Category list changed. Reload and try again." };
  }

  if (categoryIds.every((categoryId, index) => categoryId === categories[index]?.id)) {
    return { message: "Category order unchanged." };
  }

  const categoriesById = new Map(
    categories.map((category) => [category.id, category]),
  );
  const reordered = categoryIds.map((categoryId) => categoriesById.get(categoryId)!);
  const normalizationError = await normalizeCategoryPositions(
    supabase,
    reordered,
  );
  if (normalizationError) return { error: normalizationError };

  revalidateStudies();
  return { message: "Category order saved." };
}

export async function deleteCategoryAction(
  categoryId: string,
  _previousState: ActionState | null,
  _formData: FormData,
): Promise<ActionState> {
  void _previousState;
  void _formData;
  if (!isUuid(categoryId)) return { error: "Invalid category." };
  const { supabase, profile } = await requireCoach();
  if (profile.is_demo || isDemoMode()) {
    return { error: "Categories cannot be deleted in demo mode." };
  }

  const { data: category, error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId)
    .select("id")
    .maybeSingle();

  if (error) return { error: `Could not delete category: ${error.message}` };
  if (!category) {
    return { error: "Category could not be deleted or was not found." };
  }

  const { data: remaining, error: listError } = await supabase
    .from("categories")
    .select("id,position")
    .order("position")
    .order("name");
  if (listError) {
    return {
      error: `Category deleted, but ordering failed: ${listError.message}`,
    };
  }

  const normalizationError = await normalizeCategoryPositions(
    supabase,
    remaining,
  );
  if (normalizationError) return { error: normalizationError };

  revalidateStudies();
  return { message: "Category deleted." };
}

export async function createChapterAction(
  studyId: string,
  _previousState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  if (!isUuid(studyId)) return { error: "Invalid study." };
  const { supabase } = await requireCoach();
  const title = validateText(formData, "title", "Chapter title", 120);
  const pgn = validateText(formData, "pgn", "PGN", MAX_PGN_BYTES, false);
  const fen = validateText(formData, "fen", "Starting FEN", 128, false);
  const orientation = String(formData.get("orientation") ?? "white");

  if (title.error) return { error: title.error };
  if (pgn.error) return { error: pgn.error };
  if (fen.error) return { error: fen.error };
  if (!isValidOrientation(orientation)) {
    return { error: "Choose a valid board orientation." };
  }
  if (pgn.value && exceedsPgnLimit(pgn.value)) {
    return { error: "PGN must be 1 MB or smaller." };
  }

  if (fen.value) {
    const positionErrors = validatePositionFen(fen.value);
    if (positionErrors.length) {
      return { error: `Starting position is invalid: ${positionErrors.join(" ")}` };
    }
  }

  const pgnToSave = pgn.value || (fen.value ? createPositionPgn(fen.value) : "");
  const parsed = pgnToSave ? parsePgn(pgnToSave) : null;
  if (parsed && !parsed.ok) return { error: parsed.error };
  if (fen.value && parsed?.ok && parsed.tree.initialFen !== fen.value) {
    return { error: "The PGN starting position does not match the selected FEN." };
  }

  const { data: chapters, error: chaptersError } = await supabase
    .from("chapters")
    .select("id,position")
    .eq("study_id", studyId)
    .order("position");
  if (chaptersError) {
    return { error: `Could not load chapters: ${chaptersError.message}` };
  }
  const normalizationError = await normalizeChapterPositions(
    supabase,
    chapters,
  );
  if (normalizationError) return { error: normalizationError };

  const { data: chapter, error } = await supabase
    .from("chapters")
    .insert({
      study_id: studyId,
      title: title.value,
      position: chapters.length,
      pgn: pgnToSave,
      orientation,
      start_fen: parsed?.ok ? (parsed.tree.headers.FEN ?? null) : null,
    })
    .select("id")
    .single();

  if (error) return { error: `Could not add chapter: ${error.message}` };

  revalidateStudies(studyId);
  redirect(`/studies/${studyId}/edit?chapter=${chapter.id}`);
}

export async function renameChapterAction(
  studyId: string,
  chapterId: string,
  _previousState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  if (!isUuid(studyId) || !isUuid(chapterId)) {
    return { error: "Invalid chapter." };
  }
  const { supabase } = await requireCoach();
  const title = validateText(formData, "title", "Chapter title", 120);
  if (title.error) return { error: title.error };

  const { data: chapter, error } = await supabase
    .from("chapters")
    .update({ title: title.value })
    .eq("id", chapterId)
    .eq("study_id", studyId)
    .select("id")
    .maybeSingle();

  if (error) return { error: `Could not rename chapter: ${error.message}` };
  if (!chapter)
    return { error: "Chapter not found or you do not have access." };

  revalidateStudies(studyId);
  return { message: "Chapter renamed." };
}

export async function reorderChaptersAction(
  studyId: string,
  chapterIds: string[],
): Promise<ActionState> {
  if (
    !isUuid(studyId) ||
    !Array.isArray(chapterIds) ||
    chapterIds.some((chapterId) => !isUuid(chapterId)) ||
    new Set(chapterIds).size !== chapterIds.length
  ) {
    return { error: "Invalid chapter reorder request." };
  }
  const { supabase } = await requireCoach();
  const { data: chapters, error } = await supabase
    .from("chapters")
    .select("id,position")
    .eq("study_id", studyId)
    .order("position")
    .order("created_at");

  if (error) return { error: `Could not load chapters: ${error.message}` };

  const existingIds = new Set(chapters.map((chapter) => chapter.id));
  if (
    chapterIds.length !== chapters.length ||
    chapterIds.some((chapterId) => !existingIds.has(chapterId))
  ) {
    return { error: "Chapter list changed. Reload and try again." };
  }

  if (chapterIds.every((chapterId, index) => chapterId === chapters[index]?.id)) {
    return { message: "Chapter order unchanged." };
  }

  const chaptersById = new Map(chapters.map((chapter) => [chapter.id, chapter]));
  const reordered = chapterIds.map((chapterId) => chaptersById.get(chapterId)!);
  const normalizationError = await normalizeChapterPositions(
    supabase,
    reordered,
  );
  if (normalizationError) return { error: normalizationError };

  revalidateStudies(studyId);
  return { message: "Chapter order saved." };
}

export async function deleteChapterAction(
  studyId: string,
  chapterId: string,
): Promise<ActionState> {
  if (!isUuid(studyId) || !isUuid(chapterId)) {
    return { error: "Invalid chapter." };
  }
  const { supabase, profile } = await requireCoach();
  if (profile.is_demo || isDemoMode()) {
    return { error: "Chapters cannot be deleted in demo mode." };
  }

  const { data: chapter, error } = await supabase
    .from("chapters")
    .delete()
    .eq("id", chapterId)
    .eq("study_id", studyId)
    .select("id")
    .maybeSingle();

  if (error) return { error: `Could not delete chapter: ${error.message}` };
  if (!chapter)
    return { error: "Chapter could not be deleted or was not found." };

  const { data: remaining, error: listError } = await supabase
    .from("chapters")
    .select("id,position")
    .eq("study_id", studyId)
    .order("position")
    .order("created_at");
  if (listError) {
    return {
      error: `Chapter deleted, but ordering failed: ${listError.message}`,
    };
  }

  const normalizationError = await normalizeChapterPositions(
    supabase,
    remaining,
  );
  if (normalizationError) return { error: normalizationError };

  revalidateStudies(studyId);
  return { message: "Chapter deleted." };
}

export async function updateChapterPgnAction(
  studyId: string,
  chapterId: string,
  _previousState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  if (!isUuid(studyId) || !isUuid(chapterId)) {
    return { error: "Invalid chapter." };
  }
  const { supabase } = await requireCoach();
  const pgn = validateText(formData, "pgn", "PGN", MAX_PGN_BYTES, false);
  if (pgn.error) return { error: pgn.error };
  if (exceedsPgnLimit(pgn.value)) {
    return { error: "PGN must be 1 MB or smaller." };
  }

  const parsed = parsePgn(pgn.value);
  if (!parsed.ok) return { error: parsed.error };
  if (hasOversizedComment(parsed.tree.moves)) {
    return { error: "Move comments must be 5000 characters or fewer." };
  }

  const { data: chapter, error } = await supabase
    .from("chapters")
    .update({
      pgn: pgn.value,
      start_fen: parsed.tree.headers.FEN ?? null,
    })
    .eq("id", chapterId)
    .eq("study_id", studyId)
    .select("id")
    .maybeSingle();

  if (error) return { error: `Could not save PGN: ${error.message}` };
  if (!chapter)
    return { error: "Chapter not found or you do not have access." };

  revalidateStudies(studyId);
  return { message: "PGN saved." };
}

export async function saveChapterEditorAction(
  studyId: string,
  chapterId: string,
  expectedUpdatedAt: string,
  pgn: string,
  orientation: string,
): Promise<
  | { ok: true; updatedAt: string }
  | { ok: false; conflict?: boolean; error: string }
> {
  if (!isUuid(studyId) || !isUuid(chapterId)) {
    return { ok: false, error: "Invalid chapter." };
  }
  if (
    typeof expectedUpdatedAt !== "string" ||
    expectedUpdatedAt.length > 64 ||
    !Number.isFinite(Date.parse(expectedUpdatedAt))
  ) {
    return { ok: false, error: "Invalid chapter version." };
  }
  if (typeof pgn !== "string") {
    return { ok: false, error: "Invalid PGN." };
  }
  if (exceedsPgnLimit(pgn)) {
    return { ok: false, error: "PGN must be 1 MB or smaller." };
  }
  if (!isValidOrientation(orientation)) {
    return { ok: false, error: "Choose a valid board orientation." };
  }
  const { supabase } = await requireCoach();
  const parsed = parsePgn(pgn);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  if (hasOversizedComment(parsed.tree.moves)) {
    return {
      ok: false,
      error: "Move comments must be 5000 characters or fewer.",
    };
  }
  const { data: chapter, error } = await supabase
    .from("chapters")
    .update({
      pgn,
      orientation,
      start_fen: parsed.tree.headers.FEN ?? null,
    })
    .eq("id", chapterId)
    .eq("study_id", studyId)
    .eq("updated_at", expectedUpdatedAt)
    .select("updated_at")
    .maybeSingle();

  if (error) {
    return { ok: false, error: `Could not save chapter: ${error.message}` };
  }
  if (!chapter) {
    const { data: existing, error: lookupError } = await supabase
      .from("chapters")
      .select("id")
      .eq("id", chapterId)
      .eq("study_id", studyId)
      .maybeSingle();
    if (lookupError) {
      return {
        ok: false,
        error: `Could not check chapter version: ${lookupError.message}`,
      };
    }
    if (!existing) {
      return {
        ok: false,
        error: "Chapter not found or you do not have access.",
      };
    }
    return {
      ok: false,
      conflict: true,
      error: "This chapter changed somewhere else. Reload to continue.",
    };
  }

  revalidateStudies(studyId);
  return { ok: true, updatedAt: chapter.updated_at };
}

export async function importPgnAction(
  studyId: string,
  _previousState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  if (!isUuid(studyId)) return { error: "Invalid study." };
  const { supabase } = await requireCoach();
  const text = String(formData.get("pgnText") ?? "").trim();
  if (!text) return { error: "Choose a PGN file or paste PGN text." };
  if (exceedsPgnLimit(text)) return { error: "PGN must be 1 MB or smaller." };

  const games = splitPgnGames(text);
  if (games.length === 0) return { error: "No PGN games were found." };

  const chaptersToImport: Array<{
    study_id: string;
    title: string;
    position: number;
    pgn: string;
    orientation: "white";
    start_fen: string | null;
  }> = [];
  const skipped: string[] = [];
  let firstPosition = 0;

  const { data: existingChapters, error: listError } = await supabase
    .from("chapters")
    .select("id,position")
    .eq("study_id", studyId)
    .order("position");
  if (listError)
    return { error: `Could not load chapters: ${listError.message}` };
  firstPosition = existingChapters.length;

  for (const [index, game] of games.entries()) {
    const parsed = parsePgn(game);
    if (!parsed.ok) {
      skipped.push(
        `game ${index + 1}: ${parsed.error.replace(/^Invalid PGN:\s*/, "")}`,
      );
      continue;
    }

    const { Event: event, White: white, Black: black } = parsed.tree.headers;
    const fallbackTitle =
      white?.trim() && black?.trim()
        ? `${white.trim()} - ${black.trim()}`
        : `Chapter ${index + 1}`;
    chaptersToImport.push({
      study_id: studyId,
      title: (event?.trim() || fallbackTitle).slice(0, 120),
      position: firstPosition + chaptersToImport.length,
      pgn: game,
      orientation: "white",
      start_fen: parsed.tree.headers.FEN ?? null,
    });
  }

  if (chaptersToImport.length === 0) {
    return {
      error: `No valid games were imported. ${skipped.slice(0, 3).join("; ")}`,
    };
  }

  const normalizationError = await normalizeChapterPositions(
    supabase,
    existingChapters,
  );
  if (normalizationError) return { error: normalizationError };

  const { error } = await supabase.from("chapters").insert(chaptersToImport);
  if (error)
    return { error: `Could not import PGN chapters: ${error.message}` };

  revalidateStudies(studyId);
  return {
    message: `Imported ${chaptersToImport.length} chapters${
      skipped.length
        ? `, ${skipped.length} skipped: ${skipped.slice(0, 3).join("; ")}`
        : "."
    }`,
  };
}

async function checkCategory(
  supabase: Awaited<ReturnType<typeof requireCoach>>["supabase"],
  categoryId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .maybeSingle();

  if (error) return `Could not validate category: ${error.message}`;
  return data ? null : "Choose an existing category.";
}

async function normalizeCategoryPositions(
  supabase: Awaited<ReturnType<typeof requireCoach>>["supabase"],
  categories: Pick<CategoryRow, "id">[],
): Promise<string | null> {
  for (const [index, category] of categories.entries()) {
    const { error } = await supabase
      .from("categories")
      .update({ position: index + 1 })
      .eq("id", category.id);
    if (error) return `Could not save category order: ${error.message}`;
  }
  return null;
}

async function normalizeChapterPositions(
  supabase: Awaited<ReturnType<typeof requireCoach>>["supabase"],
  chapters: Pick<ChapterRow, "id">[],
): Promise<string | null> {
  for (const [index, chapter] of chapters.entries()) {
    const { error } = await supabase
      .from("chapters")
      .update({ position: index })
      .eq("id", chapter.id);
    if (error) return `Could not save chapter order: ${error.message}`;
  }
  return null;
}

function categoryMutationError(message: string, code: string): string {
  if (code === "23505") return "A category with that name already exists.";
  return `Could not save category: ${message}`;
}

function exceedsPgnLimit(value: string): boolean {
  return new TextEncoder().encode(value).byteLength > MAX_PGN_BYTES;
}

function hasOversizedComment(nodes: PgnNode[]): boolean {
  const pending = [...nodes];
  while (pending.length) {
    const node = pending.pop();
    if (!node) continue;
    if (node.comment.length > 5000) return true;
    for (const variation of node.variations) {
      pending.push(...variation);
    }
  }
  return false;
}

function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

function revalidateStudies(studyId?: string): void {
  revalidatePath("/studies");
  revalidatePath("/studies/[id]", "page");
  revalidatePath("/studies/[id]/edit", "page");
  if (studyId) {
    revalidatePath(`/studies/${studyId}`);
    revalidatePath(`/studies/${studyId}/edit`);
  }
}
