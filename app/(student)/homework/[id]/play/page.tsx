import { notFound, redirect } from "next/navigation";
import ExerciseRunner from "@/src/components/student/homework/ExerciseRunner";
import HomeworkChapterViewer from "@/src/components/student/homework/HomeworkChapterViewer";
import {
  finishStudentHomework,
  getFirstStudentHomeworkItem,
  getStudentHomeworkData,
} from "@/src/lib/data/homework-student";
import { isStudentHomeworkItemComplete } from "@/src/lib/homework/student";

export default async function StudentHomeworkPlayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ item?: string | string[] }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const requestedItemId = Array.isArray(query.item) ? query.item[0] : query.item;
  const data = await getStudentHomeworkData(id, requestedItemId);
  if (!data) notFound();

  const firstIncomplete = getFirstStudentHomeworkItem(data.items);
  const selectedItem = requestedItemId
    ? data.items.find((item) => item.id === requestedItemId) ?? firstIncomplete
    : firstIncomplete;
  if (!selectedItem) {
    if (await finishStudentHomework(id)) redirect(`/homework/${id}/results`);
    notFound();
  }

  const remaining = data.items.filter((item) =>
    item.id !== selectedItem.id &&
    item.position > selectedItem.position &&
    !isStudentHomeworkItemComplete(item),
  );
  const nextItem = remaining[0] ?? data.items.find((item) =>
    item.id !== selectedItem.id && !isStudentHomeworkItemComplete(item),
  );
  const nextHref = nextItem
    ? `/homework/${id}/play?item=${nextItem.id}`
    : null;
  if (selectedItem.itemType === "chapter") {
    if (!selectedItem.chapter) notFound();
    const chapterItems = data.items.filter((item) => item.itemType === "chapter");
    const chapterNumber = chapterItems.findIndex((item) => item.id === selectedItem.id) + 1;
    return (
      <HomeworkChapterViewer
        homework={data.homework}
        item={selectedItem as typeof selectedItem & { chapter: NonNullable<typeof selectedItem.chapter> }}
        chapterNumber={chapterNumber}
        chapterTotal={chapterItems.length}
        nextHref={nextHref}
      />
    );
  }

  const exerciseItems = data.items.filter((item) => item.itemType === "exercise");
  const exerciseNumber = exerciseItems.findIndex((item) => item.id === selectedItem.id) + 1;
  const nextExercise = exerciseItems.find((item) =>
    item.position > selectedItem.position && !isStudentHomeworkItemComplete(item),
  );
  const exerciseHref = nextExercise
    ? `/homework/${id}/play?item=${nextExercise.id}`
    : nextHref;

  return (
    <ExerciseRunner
      homework={data.homework}
      item={selectedItem}
      nextHref={exerciseHref}
      exerciseNumber={exerciseNumber}
      exerciseTotal={exerciseItems.length}
      progressItems={exerciseItems.map((item) => ({
        id: item.id,
        complete: isStudentHomeworkItemComplete(item),
      }))}
    />
  );
}