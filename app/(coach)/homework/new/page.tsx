import HomeworkEditor from "@/src/components/coach/homework/HomeworkEditor";
import { getHomeworkEditorData } from "@/src/lib/data/homework";

export default async function NewHomeworkPage() {
  const data = await getHomeworkEditorData();
  if (!data) throw new Error("Could not load the homework editor.");
  return <HomeworkEditor data={data} />;
}