import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node's native type-stripping test runner imports source TypeScript directly.
import { startLiveFromGameWorkflow, type LessonChapterInput, type TeachGameRepository } from "./teach-game.ts";

const game = {
  white: "White Player",
  black: "Black Player",
  date: "2026-12-19",
  pgn: '[Event "Test"]\n[White "White Player"]\n[Black "Black Player"]\n\n1. e4 e5 *',
};

function makeRepository(overrides: Partial<TeachGameRepository> = {}) {
  const studies = new Map<string, { id: string }>();
  const chapters = new Map<string, { id: string }>();
  const createdChapters: LessonChapterInput[] = [];
  const createdStudies: string[] = [];
  const assignments: string[] = [];
  const sessions: { studyId: string; studentId: string; chapterId: string; keep: boolean }[] = [];

  const repository: TeachGameRepository = {
    findOwnedGame: async () => game,
    isStudent: async () => true,
    findLessonsStudy: async (coachId, studentId) =>
      studies.get(`${coachId}:${studentId}`) ?? null,
    createLessonsStudy: async (coachId, studentId) => {
      const key = `${coachId}:${studentId}`;
      const study = { id: `study-${studies.size + 1}` };
      studies.set(key, study);
      createdStudies.push(key);
      return study;
    },
    ensureAssignment: async (studyId, studentId) => {
      assignments.push(`${studyId}:${studentId}`);
    },
    findLessonChapter: async (studyId, gameId) =>
      chapters.get(`${studyId}:${gameId}`) ?? null,
    createLessonChapter: async (input) => {
      const key = `${input.studyId}:${input.sourceGameId}`;
      const chapter = { id: `chapter-${chapters.size + 1}` };
      chapters.set(key, chapter);
      createdChapters.push(input);
      return chapter;
    },
    startSession: async (studyId, studentId, chapterId, keepInLessons) => {
      sessions.push({ studyId, studentId, chapterId, keep: keepInLessons });
      return { id: `session-${sessions.length}` };
    },
    ...overrides,
  };

  return { repository, createdChapters, createdStudies, assignments, sessions };
}

const input = {
  coachId: "coach-1",
  gameId: "game-1",
  studentId: "student-1",
  keepInLessons: true,
};

test("creates a lessons study once and reuses the same game chapter", async () => {
  const fake = makeRepository();

  const first = await startLiveFromGameWorkflow(input, fake.repository);
  const second = await startLiveFromGameWorkflow(
    { ...input, keepInLessons: false },
    fake.repository,
  );

  assert.deepEqual(first, {
    sessionId: "session-1",
    studyId: "study-1",
    chapterId: "chapter-1",
  });
  assert.deepEqual(second, {
    sessionId: "session-2",
    studyId: "study-1",
    chapterId: "chapter-1",
  });
  assert.equal(fake.createdStudies.length, 1);
  assert.equal(fake.createdChapters.length, 1);
  assert.deepEqual(fake.assignments, ["study-1:student-1", "study-1:student-1"]);
  assert.deepEqual(fake.sessions.map((session) => session.keep), [true, false]);
  assert.equal(fake.createdChapters[0].title, "White Player - Black Player · 2026-12-19");
  assert.equal(fake.createdChapters[0].startFen, null);
});

test("adds a different game's chapter to the student's existing lessons study", async () => {
  const fake = makeRepository();
  await startLiveFromGameWorkflow(input, fake.repository);

  const result = await startLiveFromGameWorkflow(
    { ...input, gameId: "game-2" },
    fake.repository,
  );

  assert.equal(result.studyId, "study-1");
  assert.equal(result.chapterId, "chapter-2");
  assert.equal(fake.createdStudies.length, 1);
  assert.equal(fake.createdChapters.length, 2);
});

test("rejects games that are not owned by the coach", async () => {
  const fake = makeRepository({ findOwnedGame: async () => null });

  const result = await startLiveFromGameWorkflow(input, fake.repository);

  assert.equal(result.error, "Game not found.");
  assert.equal(fake.createdStudies.length, 0);
});

test("rejects profiles that are not students", async () => {
  const fake = makeRepository({ isStudent: async () => false });

  const result = await startLiveFromGameWorkflow(input, fake.repository);

  assert.equal(result.error, "Choose a valid student.");
  assert.equal(fake.createdStudies.length, 0);
});

test("returns active-session conflicts from the existing start-session flow", async () => {
  const fake = makeRepository({
    startSession: async () => ({ error: "This student already has an active live session." }),
  });

  const result = await startLiveFromGameWorkflow(input, fake.repository);

  assert.equal(result.error, "This student already has an active live session.");
});

test("recovers from concurrent creation of a lessons study or source-game chapter", async () => {
  const fake = makeRepository();
  let firstStudyCreate = true;
  let firstChapterCreate = true;
  const originalCreateStudy = fake.repository.createLessonsStudy;
  const originalCreateChapter = fake.repository.createLessonChapter;
  fake.repository.createLessonsStudy = async (coachId, studentId) => {
    if (firstStudyCreate) {
      firstStudyCreate = false;
      await originalCreateStudy(coachId, studentId);
      throw { code: "23505" };
    }
    return originalCreateStudy(coachId, studentId);
  };
  fake.repository.createLessonChapter = async (chapter) => {
    if (firstChapterCreate) {
      firstChapterCreate = false;
      await originalCreateChapter(chapter);
      throw { code: "23505" };
    }
    return originalCreateChapter(chapter);
  };

  const result = await startLiveFromGameWorkflow(input, fake.repository);

  assert.equal(result.studyId, "study-1");
  assert.equal(result.chapterId, "chapter-1");
  assert.equal(fake.createdStudies.length, 1);
  assert.equal(fake.createdChapters.length, 1);
});