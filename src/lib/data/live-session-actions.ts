"use server";

import { revalidatePath } from "next/cache";
import { requireCoach, isUuid, isValidOrientation } from "@/src/lib/data/studies";
import type {
  LiveSharingPausedPayload,
  LiveStateEventPayload,
  LiveStatePayload,
} from "@/src/lib/live/types";
import type { Json } from "@/src/types/database.types";
import { LIVE_SESSION_IDLE_MS } from "@/src/lib/live/types";
import { getLiveSessionHref } from "@/src/lib/live/routes";
import {
  getLessonCleanupPreference,
  preserveLessonCleanupPreference,
} from "@/src/lib/live/lesson-cleanup";
import {
  startLiveFromGameWorkflow,
  startLiveFromPositionWorkflow,
  type LessonChapterInput,
  type LessonPositionChapterInput,
} from "@/src/lib/live/teach-game";
import {
  createPositionPgn,
  validatePositionFen,
} from "@/src/lib/chess/position";

export async function startLiveSession(
  studyId: string,
  studentId: string,
  chapterId: string | null,
  keepInLessons?: boolean,
): Promise<{ id?: string; error?: string }> {
  const { supabase, user } = await requireCoach();
  if (
    !isUuid(studyId) ||
    !isUuid(studentId) ||
    (chapterId !== null && !isUuid(chapterId)) ||
    (keepInLessons !== undefined && typeof keepInLessons !== "boolean")
  ) {
    return { error: "Choose a valid study, student and chapter." };
  }

  const [studyResult, studentResult, assignmentResult] = await Promise.all([
    supabase
      .from("studies")
      .select("id")
      .eq("id", studyId)
      .eq("owner_id", user.id)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("id")
      .eq("id", studentId)
      .eq("role", "student")
      .maybeSingle(),
    supabase
      .from("assignments")
      .select("study_id")
      .eq("study_id", studyId)
      .eq("student_id", studentId)
      .maybeSingle(),
  ]);
  if (studyResult.error) {
    throw new Error(`Could not verify the study: ${studyResult.error.message}`);
  }
  if (studentResult.error) {
    throw new Error(`Could not verify the student: ${studentResult.error.message}`);
  }
  if (assignmentResult.error) {
    throw new Error(`Could not verify the assignment: ${assignmentResult.error.message}`);
  }
  if (!studyResult.data || !studentResult.data || !assignmentResult.data) {
    return { error: "This student is not assigned to the selected study." };
  }

  if (chapterId) {
    const { data: chapter, error } = await supabase
      .from("chapters")
      .select("id")
      .eq("id", chapterId)
      .eq("study_id", studyId)
      .maybeSingle();
    if (error) {
      throw new Error(`Could not verify the chapter: ${error.message}`);
    }
    if (!chapter) return { error: "The selected chapter is not in this study." };
  }

  const { error: endError } = await supabase
    .from("live_sessions")
    .update({
      status: "ended",
      ended_at: new Date().toISOString(),
      student_control: false,
    })
    .eq("coach_id", user.id)
    .eq("status", "active");
  if (endError) {
    throw new Error(`Could not end the previous live session: ${endError.message}`);
  }

  const { data: session, error: insertError } = await supabase
    .from("live_sessions")
    .insert({
      coach_id: user.id,
      student_id: studentId,
      study_id: studyId,
      chapter_id: chapterId,
      state:
        keepInLessons === undefined
          ? {}
          : { lessonCleanup: { keepInLessons } },
      sharing: true,
    })
    .select("id")
    .single();
  if (insertError) {
    if (insertError.code === "23505") {
      return { error: "This student already has an active live session." };
    }
    throw new Error(`Could not start the live session: ${insertError.message}`);
  }
  return { id: session.id };
}

export async function startLiveFromGame(
  gameId: string,
  studentId: string,
  keepInLessons: boolean,
): Promise<{ sessionId?: string; url?: string; error?: string }> {
  if (
    !isUuid(gameId) ||
    !isUuid(studentId) ||
    typeof keepInLessons !== "boolean"
  ) {
    return { error: "Choose a valid game, student and Lessons preference." };
  }

  const { supabase, user } = await requireCoach();
  const result = await startLiveFromGameWorkflow(
    { gameId, studentId, coachId: user.id, keepInLessons },
    {
      findOwnedGame: async (requestedGameId, coachId) => {
        const { data: game, error } = await supabase
          .from("games")
          .select("white,black,date,pgn")
          .eq("id", requestedGameId)
          .eq("owner_id", coachId)
          .maybeSingle();
        if (error) throw new Error(`Could not load game: ${error.message}`);
        return game;
      },
      isStudent: async (requestedStudentId) => {
        const { data: student, error } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", requestedStudentId)
          .eq("role", "student")
          .maybeSingle();
        if (error) throw new Error(`Could not verify the student: ${error.message}`);
        return Boolean(student);
      },
      findLessonsStudy: async (coachId, requestedStudentId) => {
        const { data: study, error } = await supabase
          .from("studies")
          .select("id")
          .eq("owner_id", coachId)
          .eq("kind", "lessons")
          .eq("lesson_student_id", requestedStudentId)
          .maybeSingle();
        if (error) throw new Error(`Could not load the student's Lessons: ${error.message}`);
        return study;
      },
      createLessonsStudy: async (coachId, requestedStudentId) => {
        const { data: study, error } = await supabase
          .from("studies")
          .insert({
            owner_id: coachId,
            title: "Live lessons",
            kind: "lessons",
            lesson_student_id: requestedStudentId,
            category_id: null,
            is_published: true,
          })
          .select("id")
          .single();
        if (error) throw error;
        return study;
      },
      ensureAssignment: async (studyId, requestedStudentId) => {
        const { error } = await supabase.from("assignments").upsert(
          { study_id: studyId, student_id: requestedStudentId },
          { onConflict: "study_id,student_id", ignoreDuplicates: true },
        );
        if (error) throw new Error(`Could not assign Lessons to the student: ${error.message}`);
      },
      findLessonChapter: async (studyId, requestedGameId) => {
        const { data: chapter, error } = await supabase
          .from("chapters")
          .select("id")
          .eq("study_id", studyId)
          .eq("source_game_id", requestedGameId)
          .maybeSingle();
        if (error) throw new Error(`Could not load the game's lesson chapter: ${error.message}`);
        return chapter;
      },
      createLessonChapter: async (chapter: LessonChapterInput) => {
        const { data: lastChapter, error: listError } = await supabase
          .from("chapters")
          .select("position")
          .eq("study_id", chapter.studyId)
          .order("position", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (listError) {
          throw new Error(`Could not load Lessons chapters: ${listError.message}`);
        }
        const { data: created, error } = await supabase
          .from("chapters")
          .insert({
            study_id: chapter.studyId,
            source_game_id: chapter.sourceGameId,
            title: chapter.title,
            position: (lastChapter?.position ?? -1) + 1,
            pgn: chapter.pgn,
            start_fen: chapter.startFen,
            orientation: chapter.orientation,
          })
          .select("id")
          .single();
        if (error) throw error;
        return created;
      },
      startSession: (studyId, requestedStudentId, chapterId, keep) =>
        startLiveSession(studyId, requestedStudentId, chapterId, keep),
    },
  );
  if (result.error || !result.sessionId || !result.studyId || !result.chapterId) {
    return { error: result.error ?? "Could not start the live session." };
  }

  revalidatePath("/games");
  revalidatePath("/studies");
  revalidatePath("/my-studies");
  return {
    sessionId: result.sessionId,
    url: getLiveSessionHref({
      id: result.sessionId,
      studyId: result.studyId,
      studentId,
      chapterId: result.chapterId,
    }),
  };
}

export async function startLiveFromPosition(
  fen: string,
  orientation: string,
  studentId: string,
): Promise<{ sessionId?: string; url?: string; error?: string }> {
  const { supabase, user } = await requireCoach();
  if (
    typeof fen !== "string" ||
    typeof studentId !== "string" ||
    !isUuid(studentId) ||
    !isValidOrientation(orientation)
  ) {
    return { error: "Choose a valid position, board orientation and student." };
  }
  const positionErrors = validatePositionFen(fen);
  if (positionErrors.length) {
    return { error: `This position cannot be taught: ${positionErrors.join(" ")}` };
  }

  const result = await startLiveFromPositionWorkflow(
    {
      coachId: user.id,
      studentId,
      title: "Position lesson",
      fen,
      pgn: createPositionPgn(fen),
      orientation,
    },
    {
      isStudent: async (requestedStudentId) => {
        const { data: student, error } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", requestedStudentId)
          .eq("role", "student")
          .maybeSingle();
        if (error) throw new Error(`Could not verify the student: ${error.message}`);
        return Boolean(student);
      },
      findLessonsStudy: async (coachId, requestedStudentId) => {
        const { data: study, error } = await supabase
          .from("studies")
          .select("id")
          .eq("owner_id", coachId)
          .eq("kind", "lessons")
          .eq("lesson_student_id", requestedStudentId)
          .maybeSingle();
        if (error) throw new Error(`Could not load the student's Lessons: ${error.message}`);
        return study;
      },
      createLessonsStudy: async (coachId, requestedStudentId) => {
        const { data: study, error } = await supabase
          .from("studies")
          .insert({
            owner_id: coachId,
            title: "Live lessons",
            kind: "lessons",
            lesson_student_id: requestedStudentId,
            category_id: null,
            is_published: true,
          })
          .select("id")
          .single();
        if (error) throw error;
        return study;
      },
      ensureAssignment: async (studyId, requestedStudentId) => {
        const { error } = await supabase.from("assignments").upsert(
          { study_id: studyId, student_id: requestedStudentId },
          { onConflict: "study_id,student_id", ignoreDuplicates: true },
        );
        if (error) throw new Error(`Could not assign Lessons to the student: ${error.message}`);
      },
      createPositionChapter: async (chapter: LessonPositionChapterInput) => {
        const { data: lastChapter, error: listError } = await supabase
          .from("chapters")
          .select("position")
          .eq("study_id", chapter.studyId)
          .order("position", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (listError) throw new Error(`Could not load Lessons chapters: ${listError.message}`);
        const { data: created, error } = await supabase
          .from("chapters")
          .insert({
            study_id: chapter.studyId,
            title: chapter.title,
            position: (lastChapter?.position ?? -1) + 1,
            pgn: chapter.pgn,
            start_fen: chapter.startFen,
            orientation: chapter.orientation,
          })
          .select("id")
          .single();
        if (error) throw error;
        return created;
      },
      startSession: (studyId, requestedStudentId, chapterId, keep) =>
        startLiveSession(studyId, requestedStudentId, chapterId, keep),
    },
  );
  if (result.error || !result.sessionId || !result.studyId || !result.chapterId) {
    return { error: result.error ?? "Could not start the live session." };
  }

  revalidatePath("/studies");
  revalidatePath("/my-studies");
  return {
    sessionId: result.sessionId,
    url: getLiveSessionHref({
      id: result.sessionId,
      studyId: result.studyId,
      studentId,
      chapterId: result.chapterId,
    }),
  };
}

export async function saveLiveState(
  sessionId: string,
  state: LiveStateEventPayload,
): Promise<{ error?: string }> {
  const { supabase, user } = await requireCoach();
  if (!isUuid(sessionId)) return { error: "This live session is no longer available." };

  const { data: session, error: sessionError } = await supabase
    .from("live_sessions")
    .select("id,study_id,updated_at,state")
    .eq("id", sessionId)
    .eq("coach_id", user.id)
    .eq("status", "active")
    .maybeSingle();
  if (sessionError) {
    throw new Error(`Could not verify the live session: ${sessionError.message}`);
  }
  if (!session) return { error: "This live session is no longer available." };
  if (Date.now() - Date.parse(session.updated_at) >= LIVE_SESSION_IDLE_MS) {
    await supabase
      .from("live_sessions")
      .update({
        status: "ended",
        ended_at: new Date().toISOString(),
        student_control: false,
      })
      .eq("id", sessionId)
      .eq("coach_id", user.id)
      .eq("status", "active");
    return { error: "This live session ended after three hours without activity." };
  }

  const pauseState = isPauseState(state);
  if (
    pauseState &&
    state.seq !== undefined &&
    (!Number.isSafeInteger(state.seq) || state.seq < 0)
  ) {
    return { error: "The live board sequence is invalid." };
  }
  if (!pauseState && !isValidLiveState(state)) {
    return { error: "The live board state is invalid." };
  }

  if (!pauseState && session.study_id !== null) {
    const { data: chapter, error } = await supabase
      .from("chapters")
      .select("id")
      .eq("id", state.chapterId)
      .eq("study_id", session.study_id)
      .maybeSingle();
    if (error) {
      throw new Error(`Could not verify the live chapter: ${error.message}`);
    }
    if (!chapter) return { error: "The live chapter is not in this study." };
  }

  const { error } = await supabase
    .from("live_sessions")
    .update(
      pauseState
        ? {
            sharing: false,
            student_control: false,
            updated_at: new Date().toISOString(),
          }
        : {
            state: preserveLessonCleanupPreference(
              serializeLiveState(state),
              session.state,
            ),
            sharing: true,
            chapter_id: state.chapterId,
            updated_at: new Date().toISOString(),
          },
    )
    .eq("id", sessionId)
    .eq("coach_id", user.id)
    .eq("status", "active");
  if (error) throw new Error(`Could not save live state: ${error.message}`);
  return {};
}

export async function setLiveSharing(
  sessionId: string,
  sharing: boolean,
): Promise<{ error?: string }> {
  const { supabase, user } = await requireCoach();
  if (!isUuid(sessionId) || typeof sharing !== "boolean") {
    return { error: "This live session is no longer available." };
  }
  const { data: session, error: sessionError } = await supabase
    .from("live_sessions")
    .select("id,updated_at")
    .eq("id", sessionId)
    .eq("coach_id", user.id)
    .eq("status", "active")
    .maybeSingle();
  if (sessionError) {
    throw new Error(`Could not verify the live session: ${sessionError.message}`);
  }
  if (!session) return { error: "This live session is no longer available." };
  if (Date.now() - Date.parse(session.updated_at) >= LIVE_SESSION_IDLE_MS) {
    await supabase
      .from("live_sessions")
      .update({
        status: "ended",
        ended_at: new Date().toISOString(),
        student_control: false,
      })
      .eq("id", sessionId)
      .eq("coach_id", user.id)
      .eq("status", "active");
    return { error: "This live session ended after three hours without activity." };
  }
  const { data: updated, error } = await supabase
    .from("live_sessions")
    .update({
      sharing,
      ...(sharing ? {} : { student_control: false }),
      updated_at: new Date().toISOString(),
    })
    .eq("id", sessionId)
    .eq("coach_id", user.id)
    .eq("status", "active")
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Could not change live sharing: ${error.message}`);
  if (!updated) return { error: "This live session is no longer available." };
  return {};
}

export async function setLiveStudentControl(
  sessionId: string,
  enabled: boolean,
): Promise<{ error?: string }> {
  const { supabase, user } = await requireCoach();
  if (!isUuid(sessionId) || typeof enabled !== "boolean") {
    return { error: "This live session is no longer available." };
  }

  const { data: session, error: sessionError } = await supabase
    .from("live_sessions")
    .select("id,sharing,updated_at")
    .eq("id", sessionId)
    .eq("coach_id", user.id)
    .eq("status", "active")
    .maybeSingle();
  if (sessionError) {
    throw new Error(`Could not verify the live session: ${sessionError.message}`);
  }
  if (!session) return { error: "This live session is no longer available." };
  if (Date.now() - Date.parse(session.updated_at) >= LIVE_SESSION_IDLE_MS) {
    await supabase
      .from("live_sessions")
      .update({
        status: "ended",
        ended_at: new Date().toISOString(),
        student_control: false,
      })
      .eq("id", sessionId)
      .eq("coach_id", user.id)
      .eq("status", "active");
    return { error: "This live session ended after three hours without activity." };
  }
  if (enabled && !session.sharing) {
    return { error: "Student control is unavailable while sharing is paused." };
  }

  let update = supabase
    .from("live_sessions")
    .update({
      student_control: enabled,
      updated_at: new Date().toISOString(),
    })
    .eq("id", sessionId)
    .eq("coach_id", user.id)
    .eq("status", "active");
  if (enabled) update = update.eq("sharing", true);
  const { data: updated, error } = await update.select("id").maybeSingle();
  if (error) throw new Error(`Could not change student control: ${error.message}`);
  if (!updated) return { error: "This live session is no longer available." };
  return {};
}

export async function endLiveSession(
  sessionId: string,
): Promise<{
  error?: string;
  lessonRemoval?: { studentName: string };
}> {
  const { supabase, user } = await requireCoach();
  if (!isUuid(sessionId)) return { error: "This live session is no longer available." };
  const { data: session, error: sessionError } = await supabase
    .from("live_sessions")
    .select("id,student_id,study_id,chapter_id,state")
    .eq("id", sessionId)
    .eq("coach_id", user.id)
    .eq("status", "active")
    .maybeSingle();
  if (sessionError) {
    throw new Error(`Could not verify the live session: ${sessionError.message}`);
  }
  if (!session) return { error: "This live session is no longer available." };

  const lessonRemoval = await getLessonRemovalPrompt(supabase, user.id, session);
  const { data: updated, error } = await supabase
    .from("live_sessions")
    .update({
      status: "ended",
      ended_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      student_control: false,
    })
    .eq("id", sessionId)
    .eq("coach_id", user.id)
    .eq("status", "active")
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Could not end the live session: ${error.message}`);
  if (!updated) return { error: "This live session is no longer available." };
  return lessonRemoval ? { lessonRemoval } : {};
}

export async function removeTaughtGameFromLessons(
  sessionId: string,
): Promise<{ error?: string }> {
  if (!isUuid(sessionId)) return { error: "This live session is no longer available." };
  const { supabase, user, profile } = await requireCoach();
  if (profile.is_demo || process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return { error: "Games cannot be removed from Lessons in demo mode." };
  }

  const { data: session, error: sessionError } = await supabase
    .from("live_sessions")
    .select("id,student_id,study_id,chapter_id,state")
    .eq("id", sessionId)
    .eq("coach_id", user.id)
    .eq("status", "ended")
    .maybeSingle();
  if (sessionError) {
    throw new Error(`Could not verify the ended live session: ${sessionError.message}`);
  }
  if (
    !session ||
    !session.study_id ||
    !session.chapter_id ||
    getLessonCleanupPreference(session.state) !== false
  ) {
    return { error: "This game cannot be removed from Lessons." };
  }

  const { data: study, error: studyError } = await supabase
    .from("studies")
    .select("id")
    .eq("id", session.study_id)
    .eq("owner_id", user.id)
    .eq("kind", "lessons")
    .eq("lesson_student_id", session.student_id)
    .maybeSingle();
  if (studyError) {
    throw new Error(`Could not verify the student's Lessons: ${studyError.message}`);
  }
  if (!study) return { error: "This game cannot be removed from Lessons." };

  const { data: chapter, error: chapterError } = await supabase
    .from("chapters")
    .delete()
    .eq("id", session.chapter_id)
    .eq("study_id", study.id)
    .not("source_game_id", "is", null)
    .select("id")
    .maybeSingle();
  if (chapterError) {
    throw new Error(`Could not remove the game from Lessons: ${chapterError.message}`);
  }
  if (!chapter) return { error: "This game is no longer in Lessons." };

  revalidatePath("/studies");
  revalidatePath(`/studies/${study.id}`);
  revalidatePath("/my-studies");
  revalidatePath(`/my-studies/${study.id}/chapters`);
  return {};
}

type CoachSupabase = Awaited<ReturnType<typeof requireCoach>>["supabase"];

async function getLessonRemovalPrompt(
  supabase: CoachSupabase,
  coachId: string,
  session: {
    student_id: string;
    study_id: string | null;
    chapter_id: string | null;
    state: Json;
  },
): Promise<{ studentName: string } | null> {
  if (
    getLessonCleanupPreference(session.state) !== false ||
    !session.study_id ||
    !session.chapter_id
  ) {
    return null;
  }

  const [studyResult, chapterResult, studentResult] = await Promise.all([
    supabase
      .from("studies")
      .select("id")
      .eq("id", session.study_id)
      .eq("owner_id", coachId)
      .eq("kind", "lessons")
      .eq("lesson_student_id", session.student_id)
      .maybeSingle(),
    supabase
      .from("chapters")
      .select("id")
      .eq("id", session.chapter_id)
      .eq("study_id", session.study_id)
      .not("source_game_id", "is", null)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", session.student_id)
      .eq("role", "student")
      .maybeSingle(),
  ]);
  if (studyResult.error) {
    throw new Error(`Could not verify the student's Lessons: ${studyResult.error.message}`);
  }
  if (chapterResult.error) {
    throw new Error(`Could not verify the lesson chapter: ${chapterResult.error.message}`);
  }
  if (studentResult.error) {
    throw new Error(`Could not load the student: ${studentResult.error.message}`);
  }
  if (!studyResult.data || !chapterResult.data || !studentResult.data) return null;
  return { studentName: studentResult.data.full_name?.trim() || "Student" };
}

function isPauseState(
  state: LiveStateEventPayload,
): state is LiveSharingPausedPayload {
  return Boolean(
    state &&
      typeof state === "object" &&
      state.sharing === false &&
      Object.keys(state).every((key) => key === "sharing" || key === "seq"),
  );
}

function isValidLiveState(state: LiveStateEventPayload): state is LiveStatePayload {
  if (!state || typeof state !== "object" || state.sharing !== true) return false;
  const candidate = state as LiveStatePayload;
  return (
    isUuid(candidate.chapterId) &&
    Number.isSafeInteger(candidate.seq) &&
    candidate.seq >= 0 &&
    typeof candidate.fen === "string" &&
    candidate.fen.length > 0 &&
    candidate.fen.length <= 256 &&
    (candidate.path === null ||
      (Array.isArray(candidate.path) &&
        candidate.path.length <= 128 &&
        candidate.path.every((part) => Number.isSafeInteger(part) && part >= 0))) &&
    (candidate.lastMove === null ||
      (Array.isArray(candidate.lastMove) &&
        candidate.lastMove.length === 2 &&
        candidate.lastMove.every(isChessSquare))) &&
    (candidate.orientation === "white" || candidate.orientation === "black") &&
    typeof candidate.studentControl === "boolean" &&
    Array.isArray(candidate.shapes) &&
    candidate.shapes.length <= 128 &&
    candidate.shapes.every(
      (shape) =>
        shape &&
        isChessSquare(shape.orig) &&
        (shape.dest === undefined || isChessSquare(shape.dest)) &&
        typeof shape.brush === "string" &&
        ["green", "red", "blue", "yellow"].includes(shape.brush) &&
        (shape.by === "coach" || shape.by === "student"),
    ) &&
    (candidate.badge === null ||
      (candidate.badge &&
        isChessSquare(candidate.badge.square) &&
        typeof candidate.badge.symbol === "string" &&
        candidate.badge.symbol.length <= 4)) &&
    Array.isArray(candidate.tempLine) &&
    candidate.tempLine.length <= 128 &&
    candidate.tempLine.every((san) => typeof san === "string" && san.length <= 32) &&
    JSON.stringify(candidate).length <= 32_000
  );
}

function isChessSquare(value: unknown): value is string {
  return typeof value === "string" && /^[a-h][1-8]$/.test(value);
}

function serializeLiveState(state: LiveStateEventPayload): NonNullable<Json> {
  if (state.sharing === false) {
    return state.seq === undefined
      ? { sharing: false }
      : { sharing: false, seq: state.seq };
  }
  return {
    seq: state.seq,
    chapterId: state.chapterId,
    path: state.path ? [...state.path] : null,
    fen: state.fen,
    lastMove: state.lastMove ? [...state.lastMove] : null,
    orientation: state.orientation,
    shapes: state.shapes.map((shape) => ({
      orig: shape.orig,
      ...(shape.dest ? { dest: shape.dest } : {}),
      brush: shape.brush,
      by: shape.by,
    })),
    badge: state.badge ? { ...state.badge } : null,
    tempLine: [...state.tempLine],
    studentControl: state.studentControl,
    sharing: true,
  };
}