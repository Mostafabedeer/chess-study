"use server";

import { requireCoach, isUuid } from "@/src/lib/data/studies";
import type {
  LiveSharingPausedPayload,
  LiveStateEventPayload,
  LiveStatePayload,
} from "@/src/lib/live/types";
import type { Json } from "@/src/types/database.types";
import { LIVE_SESSION_IDLE_MS } from "@/src/lib/live/types";

export async function startLiveSession(
  studyId: string,
  studentId: string,
  chapterId: string | null,
): Promise<{ id?: string; error?: string }> {
  const { supabase, user } = await requireCoach();
  if (
    !isUuid(studyId) ||
    !isUuid(studentId) ||
    (chapterId !== null && !isUuid(chapterId))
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
      state: {},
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

export async function saveLiveState(
  sessionId: string,
  state: LiveStateEventPayload,
): Promise<{ error?: string }> {
  const { supabase, user } = await requireCoach();
  if (!isUuid(sessionId)) return { error: "This live session is no longer available." };

  const { data: session, error: sessionError } = await supabase
    .from("live_sessions")
    .select("id,study_id,updated_at")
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
            state: serializeLiveState(state),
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
): Promise<{ error?: string }> {
  const { supabase, user } = await requireCoach();
  if (!isUuid(sessionId)) return { error: "This live session is no longer available." };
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
  return {};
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