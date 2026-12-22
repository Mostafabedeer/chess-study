import { notFound } from "next/navigation";
import ExerciseEditor from "@/src/components/coach/exercises/ExerciseEditor";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { getExerciseForEditor } from "@/src/lib/data/exercises";
import { isUuid } from "@/src/lib/data/studies";
import { isValidExerciseFen } from "@/src/lib/chess/exercises";

export default async function EditExercisePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ fen?: string | string[] }>;
}) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const data = await getExerciseForEditor(id);
  if (!data) notFound();
  const requestedFen = Array.isArray(search.fen) ? search.fen[0] : search.fen;
  const initialFen = requestedFen && requestedFen.length <= 128 && isValidExerciseFen(requestedFen)
    ? requestedFen
    : undefined;

  return (
    <main className="exercise-editor-page">
      <Breadcrumbs items={[{ label: "Exercises", href: "/exercises" }, { label: data.exercise.title }]} />
      <ExerciseEditor
        key={JSON.stringify([data.exercise.id, initialFen])}
        exercise={data.exercise}
        solution={data.solution}
        initialFen={initialFen}
      />
    </main>
  );
}