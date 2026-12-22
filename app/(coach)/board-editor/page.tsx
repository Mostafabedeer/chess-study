import PositionEditor from "@/src/components/board-editor/PositionEditor";
import { getCoachActiveLiveSession } from "@/src/lib/data/live-sessions";
import { requireCoach, getStudiesPageData } from "@/src/lib/data/studies";
import {
  parsePositionFen,
  STARTING_POSITION_FEN,
} from "@/src/lib/chess/position";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function BoardEditorPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = await searchParams;
  const requestedFen = firstParam(search.fen);
  const parsedFen = requestedFen ? parsePositionFen(requestedFen) : null;
  const initialFen = parsedFen?.ok ? requestedFen : STARTING_POSITION_FEN;
  const initialFenError = parsedFen && !parsedFen.ok ? parsedFen.error : "";
  const requestedReturnTo = firstParam(search.returnTo);
  const returnTo = isSafeInternalPath(requestedReturnTo) ? requestedReturnTo : null;
  const initialOrientation = firstParam(search.orientation) === "black" ? "black" : "white";
  const requestedStudyId = firstParam(search.study);
  const [{ supabase }, studiesData, activeSession] = await Promise.all([
    requireCoach(),
    getStudiesPageData(),
    getCoachActiveLiveSession(),
  ]);
  const { data: students, error: studentsError } = await supabase
    .from("profiles")
    .select("id,full_name")
    .eq("role", "student")
    .order("full_name");
  if (studentsError) {
    throw new Error(`Could not load students: ${studentsError.message}`);
  }
  const studies = studiesData.studies
    .filter((study) => study.kind === "study")
    .map(({ id, title }) => ({ id, title }));

  return (
    <PositionEditor
      key={JSON.stringify([initialFen, initialOrientation, returnTo])}
      initialFen={initialFen}
      initialOrientation={initialOrientation}
      initialFenError={initialFenError}
      returnTo={returnTo}
      initialStudyId={studies.some(({ id }) => id === requestedStudyId) ? requestedStudyId : ""}
      studies={studies}
      categories={studiesData.categories.map(({ id, name }) => ({ id, name }))}
      students={students}
      activeSession={activeSession}
    />
  );
}

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function isSafeInternalPath(value: string): boolean {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return false;
  }
  try {
    return new URL(value, "https://chessstudy.invalid").origin === "https://chessstudy.invalid";
  } catch {
    return false;
  }
}