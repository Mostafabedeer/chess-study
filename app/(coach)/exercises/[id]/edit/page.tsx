import { notFound } from "next/navigation";
import ExerciseEditor from "@/src/components/coach/exercises/ExerciseEditor";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { getExerciseForEditor } from "@/src/lib/data/exercises";
import { isUuid } from "@/src/lib/data/studies";

export default async function EditExercisePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const data = await getExerciseForEditor(id);
  if (!data) notFound();

  return (
    <main className="exercise-editor-page">
      <Breadcrumbs items={[{ label: "Exercises", href: "/exercises" }, { label: data.exercise.title }]} />
      <ExerciseEditor exercise={data.exercise} solution={data.solution} />
    </main>
  );
}