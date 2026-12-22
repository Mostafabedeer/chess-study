// @ts-expect-error Node's native type-stripping runner imports source TypeScript directly.
import { parsePgn } from "../chess/pgn.ts";

export interface TeachableGame {
  white: string | null;
  black: string | null;
  date: string | null;
  pgn: string;
}

export interface LessonsStudyRef {
  id: string;
}

export interface LessonChapterRef {
  id: string;
}

export interface LessonChapterInput {
  studyId: string;
  sourceGameId: string;
  title: string;
  pgn: string;
  startFen: string | null;
  orientation: "white";
}

export interface TeachGameRepository {
  findOwnedGame(gameId: string, coachId: string): Promise<TeachableGame | null>;
  isStudent(studentId: string): Promise<boolean>;
  findLessonsStudy(coachId: string, studentId: string): Promise<LessonsStudyRef | null>;
  createLessonsStudy(coachId: string, studentId: string): Promise<LessonsStudyRef>;
  ensureAssignment(studyId: string, studentId: string): Promise<void>;
  findLessonChapter(studyId: string, gameId: string): Promise<LessonChapterRef | null>;
  createLessonChapter(input: LessonChapterInput): Promise<LessonChapterRef>;
  startSession(
    studyId: string,
    studentId: string,
    chapterId: string,
    keepInLessons: boolean,
  ): Promise<{ id?: string; error?: string }>;
}

export interface LessonPositionChapterInput {
  studyId: string;
  title: string;
  pgn: string;
  startFen: string;
  orientation: "white" | "black";
}

export type TeachPositionRepository = Pick<
  TeachGameRepository,
  | "isStudent"
  | "findLessonsStudy"
  | "createLessonsStudy"
  | "ensureAssignment"
  | "startSession"
> & {
  createPositionChapter(input: LessonPositionChapterInput): Promise<LessonChapterRef>;
};

export async function startLiveFromGameWorkflow(
  input: {
    gameId: string;
    studentId: string;
    coachId: string;
    keepInLessons: boolean;
  },
  repository: TeachGameRepository,
): Promise<{
  sessionId?: string;
  studyId?: string;
  chapterId?: string;
  error?: string;
}> {
  if (typeof input.keepInLessons !== "boolean") {
    return { error: "Choose whether to keep this game in Lessons." };
  }

  const game = await repository.findOwnedGame(input.gameId, input.coachId);
  if (!game) return { error: "Game not found." };

  if (!(await repository.isStudent(input.studentId))) {
    return { error: "Choose a valid student." };
  }

  const parsed = parsePgn(game.pgn);
  if (!parsed.ok || parsed.tree.moves.length === 0) {
    return {
      error: parsed.ok
        ? "This game has no moves and cannot be taught live."
        : `This game has invalid PGN: ${parsed.error}`,
    };
  }

  const study = await findOrCreateLessonsStudy(
    repository,
    input.coachId,
    input.studentId,
  );
  await repository.ensureAssignment(study.id, input.studentId);

  const chapter = await findOrCreateLessonChapter(
    repository,
    study.id,
    input.gameId,
    game,
    parsed.tree.headers.FEN ?? null,
  );

  const session = await repository.startSession(
    study.id,
    input.studentId,
    chapter.id,
    input.keepInLessons,
  );
  if (session.error) return { error: session.error };
  if (!session.id) return { error: "Could not start the live session." };

  return {
    sessionId: session.id,
    studyId: study.id,
    chapterId: chapter.id,
  };
}

export async function startLiveFromPositionWorkflow(
  input: {
    coachId: string;
    studentId: string;
    title: string;
    fen: string;
    pgn: string;
    orientation: "white" | "black";
  },
  repository: TeachPositionRepository,
): Promise<{
  sessionId?: string;
  studyId?: string;
  chapterId?: string;
  error?: string;
}> {
  if (!input.title.trim()) return { error: "Enter a title for this position." };
  if (input.orientation !== "white" && input.orientation !== "black") {
    return { error: "Choose a valid board orientation." };
  }
  if (!(await repository.isStudent(input.studentId))) {
    return { error: "Choose a valid student." };
  }

  const parsed = parsePgn(input.pgn);
  if (!parsed.ok) return { error: `This position has invalid PGN: ${parsed.error}` };
  if (parsed.tree.initialFen !== input.fen || parsed.tree.moves.length > 0) {
    return { error: "The position chapter must start from this FEN and contain no moves." };
  }

  const study = await findOrCreateLessonsStudy(
    repository,
    input.coachId,
    input.studentId,
  );
  await repository.ensureAssignment(study.id, input.studentId);
  const chapter = await repository.createPositionChapter({
    studyId: study.id,
    title: input.title.trim(),
    pgn: input.pgn,
    startFen: input.fen,
    orientation: input.orientation,
  });
  const session = await repository.startSession(
    study.id,
    input.studentId,
    chapter.id,
    true,
  );
  if (session.error) return { error: session.error };
  if (!session.id) return { error: "Could not start the live session." };

  return { sessionId: session.id, studyId: study.id, chapterId: chapter.id };
}

async function findOrCreateLessonsStudy(
  repository: Pick<TeachGameRepository, "findLessonsStudy" | "createLessonsStudy">,
  coachId: string,
  studentId: string,
): Promise<LessonsStudyRef> {
  const existing = await repository.findLessonsStudy(coachId, studentId);
  if (existing) return existing;

  try {
    return await repository.createLessonsStudy(coachId, studentId);
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const concurrent = await repository.findLessonsStudy(coachId, studentId);
    if (concurrent) return concurrent;
    throw error;
  }
}

async function findOrCreateLessonChapter(
  repository: TeachGameRepository,
  studyId: string,
  gameId: string,
  game: TeachableGame,
  startFen: string | null,
): Promise<LessonChapterRef> {
  const existing = await repository.findLessonChapter(studyId, gameId);
  if (existing) return existing;

  const white = game.white?.trim() || "Unknown";
  const black = game.black?.trim() || "Unknown";
  const date = game.date?.trim();
  const input: LessonChapterInput = {
    studyId,
    sourceGameId: gameId,
    title: `${white} - ${black}${date ? ` · ${date}` : ""}`,
    pgn: game.pgn,
    startFen,
    orientation: "white",
  };

  try {
    return await repository.createLessonChapter(input);
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const concurrent = await repository.findLessonChapter(studyId, gameId);
    if (concurrent) return concurrent;
    throw error;
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}