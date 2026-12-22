import AnalysisBoard from "@/src/components/coach/AnalysisBoard";
import {
  parsePositionFen,
  STARTING_POSITION_FEN,
  validatePosition,
} from "@/src/lib/chess/position";
import { getStudiesPageData } from "@/src/lib/data/studies";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function AnalysisPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = await searchParams;
  const requestedFen = firstParam(search.fen) || STARTING_POSITION_FEN;
  const parsed = parsePositionFen(requestedFen);
  const errors = parsed.ok ? validatePosition(parsed.position) : [parsed.error];
  const initialFen = errors.length === 0 ? requestedFen : STARTING_POSITION_FEN;
  const studiesData = await getStudiesPageData();
  return (
    <AnalysisBoard
      initialFen={initialFen}
      initialError={errors.length ? errors.join(" ") : ""}
      studies={studiesData.studies
        .filter((study) => study.kind === "study")
        .map(({ id, title }) => ({ id, title }))}
      categories={studiesData.categories.map(({ id, name }) => ({ id, name }))}
    />
  );
}

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}