"use server";

import { revalidatePath } from "next/cache";
import { parsePgn } from "@/src/lib/chess/pgn";
import {
  createPositionPgn,
  validatePositionFen,
} from "@/src/lib/chess/position";
import { isUuid, requireCoach, isValidOrientation } from "@/src/lib/data/studies";

const MAX_PGN_BYTES = 1_048_576;

export interface CreatePositionChapterInput {
  studyId?: string;
  studyTitle?: string;
  categoryId?: string;
  title: string;
  fen: string;
  orientation: string;
  pgn?: string;
}

export interface CreatePositionChapterResult {
  studyId?: string;
  chapterId?: string;
  error?: string;
}

export async function createPositionChapterAction(
  input: CreatePositionChapterInput,
): Promise<CreatePositionChapterResult> {
  const { supabase, user } = await requireCoach();
  if (
    typeof input !== "object" ||
    input === null ||
    typeof input.title !== "string" ||
    !input.title.trim() ||
    input.title.trim().length > 120
  ) {
    return { error: "Enter a chapter title of 120 characters or fewer." };
  }
  if (!isValidOrientation(input.orientation)) {
    return { error: "Choose a valid board orientation." };
  }

  const fen = typeof input.fen === "string" ? input.fen.trim() : "";
  const positionErrors = validatePositionFen(fen);
  if (positionErrors.length) {
    return { error: `This position cannot be saved: ${positionErrors.join(" ")}` };
  }

  let pgn = createPositionPgn(fen);
  if (input.pgn !== undefined) {
    if (typeof input.pgn !== "string" || new TextEncoder().encode(input.pgn).length > MAX_PGN_BYTES) {
      return { error: "PGN must be 1 MB or smaller." };
    }
    const parsed = parsePgn(input.pgn);
    if (!parsed.ok) return { error: `This line has invalid PGN: ${parsed.error}` };
    if (parsed.tree.initialFen !== fen) {
      return { error: "The PGN starting position does not match the selected FEN." };
    }
    pgn = input.pgn;
  }

  let studyId = "";
  if (input.studyId) {
    if (typeof input.studyId !== "string" || !isUuid(input.studyId)) {
      return { error: "Choose a valid study." };
    }
    const { data: study, error } = await supabase
      .from("studies")
      .select("id")
      .eq("id", input.studyId)
      .eq("owner_id", user.id)
      .eq("kind", "study")
      .maybeSingle();
    if (error) return { error: `Could not load the study: ${error.message}` };
    if (!study) return { error: "Study not found or you do not have access." };
    studyId = study.id;
  } else {
    const studyTitle = typeof input.studyTitle === "string" ? input.studyTitle.trim() : "";
    if (!studyTitle || studyTitle.length > 120) {
      return { error: "Enter a study title of 120 characters or fewer." };
    }
    const categoryId = input.categoryId;
    if (typeof categoryId !== "string" || !isUuid(categoryId)) {
      return { error: "Choose a valid category." };
    }
    const { data: category, error: categoryError } = await supabase
      .from("categories")
      .select("id")
      .eq("id", categoryId)
      .maybeSingle();
    if (categoryError) return { error: `Could not verify the category: ${categoryError.message}` };
    if (!category) return { error: "Choose a valid category." };

    const { data: study, error } = await supabase
      .from("studies")
      .insert({
        owner_id: user.id,
        title: studyTitle,
        description: null,
        category_id: categoryId,
      })
      .select("id")
      .single();
    if (error) return { error: `Could not create the study: ${error.message}` };
    studyId = study.id;
  }

  const { data: lastChapter, error: listError } = await supabase
    .from("chapters")
    .select("position")
    .eq("study_id", studyId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (listError) return { error: `Could not load chapters: ${listError.message}` };

  const { data: chapter, error: chapterError } = await supabase
    .from("chapters")
    .insert({
      study_id: studyId,
      title: input.title.trim(),
      position: (lastChapter?.position ?? -1) + 1,
      pgn,
      orientation: input.orientation,
      start_fen: fen,
    })
    .select("id")
    .single();
  if (chapterError) {
    return { error: `Could not add the chapter: ${chapterError.message}` };
  }

  revalidatePath("/studies");
  revalidatePath(`/studies/${studyId}`);
  revalidatePath(`/studies/${studyId}/edit`);
  revalidatePath("/my-studies");
  return { studyId, chapterId: chapter.id };
}