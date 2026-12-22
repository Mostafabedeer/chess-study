import { notFound } from "next/navigation";
import HomeworkEditor from "@/src/components/coach/homework/HomeworkEditor";
import { getHomeworkEditorData } from "@/src/lib/data/homework";

export default async function EditHomeworkPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getHomeworkEditorData(id);
  if (!data) notFound();
  return <HomeworkEditor data={data} />;
}