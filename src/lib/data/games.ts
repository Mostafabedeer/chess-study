import "server-only";

import type { Tables } from "@/src/types/database.types";
import { isUuid, requireCoach } from "@/src/lib/data/studies";
import { getCoachActiveLiveSession } from "@/src/lib/data/live-sessions";

type Game = Tables<"games">;

export interface GameFilters {
  search: string;
  result: string;
  opening: string;
  year: number | null;
  page: number;
}

export interface TeachLiveStudent {
  id: string;
  full_name: string | null;
  lastSessionAt: string | null;
}

export async function getTeachLiveOptionsData() {
  const { supabase, user } = await requireCoach();
  const [studentsResult, sessionsResult, activeSession] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,full_name")
      .eq("role", "student")
      .order("full_name"),
    supabase
      .from("live_sessions")
      .select("student_id,started_at")
      .eq("coach_id", user.id)
      .order("started_at", { ascending: false }),
    getCoachActiveLiveSession(),
  ]);
  if (studentsResult.error) {
    throw new Error(`Could not load students: ${studentsResult.error.message}`);
  }
  if (sessionsResult.error) {
    throw new Error(`Could not load student session history: ${sessionsResult.error.message}`);
  }

  const lastSessionByStudent = new Map<string, string>();
  for (const session of sessionsResult.data) {
    if (!lastSessionByStudent.has(session.student_id)) {
      lastSessionByStudent.set(session.student_id, session.started_at);
    }
  }

  return {
    students: studentsResult.data.map((student) => ({
      ...student,
      lastSessionAt: lastSessionByStudent.get(student.id) ?? null,
    })),
    activeSession,
  };
}

export async function getGamesPageData(filters: GameFilters) {
  const { supabase } = await requireCoach();
  const makeQuery = () => {
    let query = supabase
      .from("games")
      .select(
        "id,white,white_elo,black,black_elo,result,opening,eco,event,date,year,created_at",
        { count: "exact" },
      )
      .order("date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });

    if (filters.result) query = query.eq("result", filters.result);
    const textFilters = [];
    if (filters.search) {
      textFilters.push(
        `or(${buildIlikeOr(["white", "black", "event", "opening"], filters.search)})`,
      );
    }
    if (filters.opening) {
      textFilters.push(`or(${buildIlikeOr(["opening", "eco"], filters.opening)})`);
    }
    if (textFilters.length > 0) query = query.or(`and(${textFilters.join(",")})`);
    if (filters.year !== null) query = query.eq("year", filters.year);
    return query;
  };

  const pageSize = 10;
  const requestedPage = Math.max(1, filters.page);
  const firstResult = await makeQuery().range(
    (requestedPage - 1) * pageSize,
    requestedPage * pageSize - 1,
  );
  if (firstResult.error) {
    throw new Error(`Could not load games: ${firstResult.error.message}`);
  }

  let games = firstResult.data;
  const total = firstResult.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, pageCount);
  if (page !== requestedPage) {
    const result = await makeQuery().range(
      (page - 1) * pageSize,
      page * pageSize - 1,
    );
    if (result.error) {
      throw new Error(`Could not load games: ${result.error.message}`);
    }
    games = result.data;
  }
  if (!games) throw new Error("Could not load games.");

  return { games, total, page, pageCount, pageSize };
}

export async function getGameDetailData(gameId: string): Promise<Game | null> {
  if (!isUuid(gameId)) return null;
  const { supabase, user } = await requireCoach();
  const { data: game, error } = await supabase
    .from("games")
    .select("*")
    .eq("id", gameId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Could not load game: ${error.message}`);
  return game;
}

export async function getGameStudyDestinations() {
  const { supabase } = await requireCoach();
  const [
    { data: studies, error: studiesError },
    { data: categories, error: categoriesError },
  ] = await Promise.all([
    supabase.from("studies").select("id,title").order("title"),
    supabase.from("categories").select("id,name").order("position").order("name"),
  ]);
  if (studiesError) {
    throw new Error(`Could not load studies: ${studiesError.message}`);
  }
  if (categoriesError) {
    throw new Error(`Could not load categories: ${categoriesError.message}`);
  }
  return { studies, categories };
}

function buildIlikeOr(columns: string[], input: string): string {
  const pattern = `"%${input.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}%"`;
  return columns.map((column) => `${column}.ilike.${pattern}`).join(",");
}
