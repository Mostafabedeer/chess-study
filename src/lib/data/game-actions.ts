"use server";

import { revalidatePath } from "next/cache";
import { parsePgn } from "@/src/lib/chess/pgn";
import {
  parsePgnGame,
  type ImportedPgnGame,
  type PgnGameInput,
} from "@/src/lib/chess/pgn-import";
import { isUuid, requireCoach } from "@/src/lib/data/studies";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_DEMO_FILE_BYTES = 200 * 1024;
const MAX_GAMES_PER_BATCH = 500;

export interface BatchImportFailure {
  gameNumber: number;
  reason: string;
}

export interface BatchImportResult {
  inserted: number;
  duplicates: number;
  failures: BatchImportFailure[];
}

export async function importGamesBatchAction(
  inputs: PgnGameInput[],
  sourceBytes: number,
): Promise<BatchImportResult> {
  const { supabase, user } = await requireCoach();
  validateBatch(inputs, sourceBytes);

  const parsed = await parseBatch(inputs);
  if (parsed.games.length === 0) {
    return { inserted: 0, duplicates: 0, failures: parsed.failures };
  }

  const rows = parsed.games.map((game) => ({
    owner_id: user.id,
    student_id: null,
    white: game.white,
    black: game.black,
    white_elo: game.whiteElo,
    black_elo: game.blackElo,
    result: game.result,
    event: game.event,
    date: game.date,
    year: game.year,
    eco: game.eco,
    opening: game.opening,
    fingerprint: game.fingerprint,
    pgn: game.pgn,
  }));
  const { data: insertedGames, error } = await supabase
    .from("games")
    .upsert(rows, {
      onConflict: "owner_id,fingerprint",
      ignoreDuplicates: true,
    })
    .select("id");
  if (error) {
    throw new Error(`Could not import games: ${error.message}`);
  }

  const inserted = insertedGames.length;
  if (inserted > 0) {
    revalidatePath("/games");
    revalidatePath("/dashboard");
  }
  return {
    inserted,
    duplicates: parsed.games.length - inserted,
    failures: parsed.failures,
  };
}

export async function importPgnChaptersBatchAction(
  studyId: string,
  inputs: PgnGameInput[],
  sourceBytes: number,
): Promise<{ imported: number; failures: BatchImportFailure[] }> {
  if (typeof studyId !== "string" || !isUuid(studyId)) {
    throw new Error("Choose a valid study.");
  }
  const { supabase, user } = await requireCoach();
  validateBatch(inputs, sourceBytes);

  const { data: study, error: studyError } = await supabase
    .from("studies")
    .select("id")
    .eq("id", studyId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (studyError) {
    throw new Error(`Could not verify the study: ${studyError.message}`);
  }
  if (!study) throw new Error("Study not found or you do not have access.");

  const parsed = await parseBatch(inputs);
  if (parsed.games.length === 0) {
    return { imported: 0, failures: parsed.failures };
  }

  const { data: lastChapter, error: chapterError } = await supabase
    .from("chapters")
    .select("position")
    .eq("study_id", study.id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (chapterError) {
    throw new Error(`Could not load study chapters: ${chapterError.message}`);
  }

  const firstPosition = (lastChapter?.position ?? -1) + 1;
  const rows = parsed.games.map((game, index) => {
    const event = game.event?.trim();
    const white = game.white?.trim();
    const black = game.black?.trim();
    const title =
      event ||
      (white && black ? `${white} - ${black}` : `Chapter ${game.gameNumber}`);
    return {
      study_id: study.id,
      title: title.replace(/\s+/g, " ").slice(0, 120),
      position: firstPosition + index,
      pgn: game.pgn,
      orientation: "white" as const,
      start_fen: game.startFen,
    };
  });

  const { error } = await supabase.from("chapters").insert(rows);
  if (error) {
    throw new Error(`Could not import study chapters: ${error.message}`);
  }

  revalidatePath("/studies");
  revalidatePath(`/studies/${study.id}/edit`);
  return { imported: rows.length, failures: parsed.failures };
}

export async function addGameToStudyAction(
  gameId: string,
  destination:
    | { kind: "existing"; studyId: string }
    | { kind: "new"; title: string; categoryId: string },
): Promise<{ message?: string; error?: string; editorHref?: string }> {
  if (typeof gameId !== "string" || !isUuid(gameId)) {
    return { error: "Game not found." };
  }
  if (!isAddGameDestination(destination)) {
    return { error: "Choose a valid study destination." };
  }
  const { supabase, user } = await requireCoach();
  const { data: game, error: gameError } = await supabase
    .from("games")
    .select("white,black,pgn")
    .eq("id", gameId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (gameError) {
    throw new Error(`Could not load game: ${gameError.message}`);
  }
  if (!game) return { error: "Game not found." };

  const parsed = parsePgn(game.pgn);
  if (!parsed.ok || parsed.tree.moves.length === 0) {
    return {
      error: parsed.ok
        ? "This game has no moves and cannot be added to a study."
        : `This game has invalid PGN: ${parsed.error}`,
    };
  }

  let studyId: string;
  let createdStudy = false;
  if (destination.kind === "existing") {
    if (!isUuid(destination.studyId)) return { error: "Choose a valid study." };
    const { data: study, error } = await supabase
      .from("studies")
      .select("id")
      .eq("id", destination.studyId)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (error) {
      throw new Error(`Could not verify the study: ${error.message}`);
    }
    if (!study) return { error: "Study not found or you do not have access." };
    studyId = study.id;
  } else {
    const title = destination.title.trim();
    if (!title || title.length > 120) {
      return { error: "Study title must be between 1 and 120 characters." };
    }
    if (!isUuid(destination.categoryId)) {
      return { error: "Choose a valid study category." };
    }
    const { data: category, error: categoryError } = await supabase
      .from("categories")
      .select("id")
      .eq("id", destination.categoryId)
      .maybeSingle();
    if (categoryError) {
      throw new Error(`Could not verify the category: ${categoryError.message}`);
    }
    if (!category) return { error: "Choose an existing category." };

    const { data: study, error } = await supabase
      .from("studies")
      .insert({
        owner_id: user.id,
        title,
        category_id: category.id,
      })
      .select("id")
      .single();
    if (error) {
      throw new Error(`Could not create study: ${error.message}`);
    }
    studyId = study.id;
    createdStudy = true;
  }

  const { data: lastChapter, error: chapterListError } = await supabase
    .from("chapters")
    .select("position")
    .eq("study_id", studyId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (chapterListError) {
    throw new Error(`Could not load study chapters: ${chapterListError.message}`);
  }

  const white = game.white?.trim() || "White";
  const black = game.black?.trim() || "Black";
  const chapterTitle = `${white} - ${black}`.replace(/\s+/g, " ").slice(0, 120);
  const { data: chapter, error: insertError } = await supabase
    .from("chapters")
    .insert({
      study_id: studyId,
      title: chapterTitle,
      position: (lastChapter?.position ?? -1) + 1,
      pgn: game.pgn,
      orientation: "white",
      start_fen: parsed.tree.headers.FEN ?? null,
    })
    .select("id")
    .single();
  if (insertError) {
    const context = createdStudy
      ? "The study was created, but its game chapter could not be added."
      : "Could not add the game to the study.";
    throw new Error(`${context} ${insertError.message}`);
  }

  revalidatePath("/studies");
  revalidatePath(`/studies/${studyId}/edit`);
  return {
    message: "Game added to study.",
    editorHref: `/studies/${studyId}/edit?chapter=${chapter.id}`,
  };
}

export async function deleteGameAction(
  gameId: string,
): Promise<{ error?: string }> {
  if (typeof gameId !== "string" || !isUuid(gameId)) {
    return { error: "Game not found." };
  }
  const { supabase, user, profile } = await requireCoach();
  if (profile.is_demo || process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return { error: "Games cannot be deleted in demo mode." };
  }

  const { data: deleted, error } = await supabase
    .from("games")
    .delete()
    .eq("id", gameId)
    .eq("owner_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) {
    throw new Error(`Could not delete game: ${error.message}`);
  }
  if (!deleted) return { error: "Game could not be deleted or was not found." };

  revalidatePath("/games");
  revalidatePath("/dashboard");
  return {};
}

async function parseBatch(
  inputs: PgnGameInput[],
): Promise<{
  games: ImportedPgnGame[];
  failures: BatchImportFailure[];
}> {
  const games: ImportedPgnGame[] = [];
  const failures: BatchImportFailure[] = [];

  for (const input of inputs) {
    const parsed = await parsePgnGame(input.pgn, input.gameNumber);
    if (parsed.ok) {
      games.push(parsed.game);
    } else {
      failures.push({ gameNumber: parsed.gameNumber, reason: parsed.reason });
    }
  }
  return { games, failures };
}

function validateBatch(inputs: PgnGameInput[], sourceBytes: number): void {
  if (!Array.isArray(inputs) || inputs.length === 0) {
    throw new Error("Import batch must contain at least one game.");
  }
  if (inputs.length > MAX_GAMES_PER_BATCH) {
    throw new Error(`Import batches are limited to ${MAX_GAMES_PER_BATCH} games.`);
  }
  if (!Number.isSafeInteger(sourceBytes) || sourceBytes < 1) {
    throw new Error("The PGN file size is invalid.");
  }
  const maxBytes =
    process.env.NEXT_PUBLIC_DEMO_MODE === "true"
      ? MAX_DEMO_FILE_BYTES
      : MAX_FILE_BYTES;
  if (sourceBytes > maxBytes) {
    throw new Error(
      process.env.NEXT_PUBLIC_DEMO_MODE === "true"
        ? "PGN files in demo mode must be 200 KB or smaller."
        : "PGN files must be 20 MB or smaller.",
    );
  }

  const encoder = new TextEncoder();
  const numbers = new Set<number>();
  let batchBytes = 0;
  const untrustedInputs: unknown = inputs;
  if (!Array.isArray(untrustedInputs)) {
    throw new Error("Import batch must be an array.");
  }
  for (const value of untrustedInputs) {
    if (!isPgnGameInput(value)) {
      throw new Error("Import batch contains an invalid game.");
    }
    if (numbers.has(value.gameNumber)) {
      throw new Error("Import batch contains duplicate game numbers.");
    }
    numbers.add(value.gameNumber);
    batchBytes += encoder.encode(value.pgn).byteLength;
    if (batchBytes > sourceBytes) {
      throw new Error("Import batch is larger than the submitted PGN file.");
    }
  }

}

function isPgnGameInput(value: unknown): value is PgnGameInput {
  if (
    typeof value !== "object" ||
    value === null ||
    !("gameNumber" in value) ||
    !("pgn" in value)
  ) {
    return false;
  }
  return (
    typeof value.gameNumber === "number" &&
    Number.isSafeInteger(value.gameNumber) &&
    value.gameNumber >= 1 &&
    typeof value.pgn === "string"
  );
}

function isAddGameDestination(
  value: unknown,
): value is
  | { kind: "existing"; studyId: string }
  | { kind: "new"; title: string; categoryId: string } {
  if (typeof value !== "object" || value === null || !("kind" in value)) {
    return false;
  }
  if (value.kind === "existing") {
    return "studyId" in value && typeof value.studyId === "string";
  }
  if (value.kind === "new") {
    return (
      "title" in value &&
      typeof value.title === "string" &&
      "categoryId" in value &&
      typeof value.categoryId === "string"
    );
  }
  return false;
}
