import { notFound } from "next/navigation";
import { Chess } from "chess.js";
import ExerciseEditor from "@/src/components/coach/exercises/ExerciseEditor";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { isValidExerciseFen, validateExerciseLines } from "@/src/lib/chess/exercises";
import type { ExerciseSource } from "@/src/lib/data/exercises";
import { isUuid } from "@/src/lib/data/studies";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function NewExercisePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = await searchParams;
  const requestedFen = firstParam(search.fen).slice(0, 128);
  const fen = isValidExerciseFen(requestedFen) ? requestedFen : new Chess().fen();
  const moves = firstParam(search.moves)
    .split(".")
    .filter((move) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move))
    .slice(0, 240);
  const verifiedLine = moves.length ? validateExerciseLines(fen, [moves]) : null;
  const initialLines = verifiedLine?.ok ? verifiedLine.lines : [];
  const studyId = firstParam(search.study);
  const chapterId = firstParam(search.chapter);
  const source: ExerciseSource =
    isUuid(studyId) && isUuid(chapterId)
      ? { type: "study", study_id: studyId, chapter_id: chapterId }
      : { type: "manual" };

  if (firstParam(search.study) && source.type !== "study") notFound();

  return (
    <main className="exercise-editor-page">
      <Breadcrumbs items={[{ label: "Exercises", href: "/exercises" }, { label: "New exercise" }]} />
      <ExerciseEditor
        key={JSON.stringify([fen, initialLines, source])}
        initialFen={fen}
        initialLines={initialLines}
        initialSource={source}
      />
    </main>
  );
}

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}