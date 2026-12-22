import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageContainer, PageHeader, Pill, ProgressRing } from "@/src/components/ui";
import { ButtonLink } from "@/src/components/ui/Button";
import {
  finishStudentHomework,
  getStudentHomeworkData,
} from "@/src/lib/data/homework-student";
import { formatHomeworkDueDate } from "@/src/lib/homework/dates";
import { getHomeworkScore } from "@/src/lib/homework/stats";

export default async function StudentHomeworkResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getStudentHomeworkData(id, undefined, false);
  if (!data) notFound();
  if (data.assignment.status !== "completed" && data.assignment.status !== "reviewed") {
    if (await finishStudentHomework(id)) redirect(`/homework/${id}/results`);
    redirect(`/homework/${id}/play`);
  }

  const score = getHomeworkScore(data.solvedCount, data.exerciseCount);
  const exercises = data.items.filter((item) => item.itemType === "exercise");
  const chapters = data.items.filter((item) => item.itemType === "chapter");
  const totalTries = exercises.reduce((total, item) =>
    total + (item.attempt?.wrong_moves ?? 0) + (item.attempt?.status === "solved" ? 1 : 0), 0,
  );
  const totalHints = exercises.reduce((total, item) => total + (item.attempt?.hints_used ?? 0), 0);
  const reviewed = data.assignment.status === "reviewed";

  return (
    <main className="student-homework-results">
      <PageContainer>
        <nav className="student-homework-results__breadcrumbs" aria-label="Breadcrumb">
          <Link href="/homework">Homework</Link>
          <span aria-hidden="true">›</span>
          <span>{data.homework.title}</span>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Results</span>
        </nav>
        <PageHeader
          title={`Well done, ${data.solvedCount} of ${data.exerciseCount} solved`}
          subtitle={data.completedLate ? "Completed after the due date." : "Your homework is complete."}
        />
        <section className="ui-card student-homework-results__summary" aria-label="Homework summary">
          <ProgressRing
            value={score ?? 0}
            max={100}
            label="Homework score"
            displayLabel={score === null ? "—" : `${score}%`}
          />
          <div className="student-homework-results__stat">
            <strong>{formatDuration(data.totalTimeSeconds)}</strong>
            <span>Total time</span>
          </div>
          <div className="student-homework-results__stat">
            <strong>{totalTries}</strong>
            <span>{totalTries === 1 ? "try" : "tries"} in total</span>
          </div>
          <div className="student-homework-results__stat">
            <strong>{totalHints}</strong>
            <span>{totalHints === 1 ? "hint" : "hints"} used</span>
          </div>
          {data.homework.dueAt && (
            <p className="student-homework-results__due">
              Due {formatHomeworkDueDate(data.homework.dueAt, data.homework.dueTimezone)}
            </p>
          )}
        </section>

        <section className="ui-card student-homework-results__items" aria-label="Exercise results">
          {exercises.map((item) => {
            const solved = item.attempt?.status === "solved";
            const attempts = (item.attempt?.wrong_moves ?? 0) + (solved ? 1 : 0);
            const hints = item.attempt?.hints_used ?? 0;
            return (
              <article key={item.id} className="student-homework-result-row">
                <span className={`student-homework-result-row__mark${solved ? " is-solved" : " is-missed"}`} aria-label={solved ? "Solved" : "Not solved"}>
                  {solved ? "✓" : "×"}
                </span>
                <h2>{item.title}</h2>
                <span>{attempts} {attempts === 1 ? "try" : "tries"}</span>
                <span>{hints} {hints === 1 ? "hint" : "hints"}</span>
              </article>
            );
          })}
          {chapters.map((item) => (
            <article key={item.id} className="student-homework-result-row">
              <span className={`student-homework-result-row__mark${item.reviewedAt ? " is-solved" : " is-missed"}`} aria-label={item.reviewedAt ? "Reviewed" : "Not reviewed"}>
                {item.reviewedAt ? "✓" : "×"}
              </span>
              <h2>{item.title}</h2>
              <span className="student-homework-result-row__chapter-status">
                {item.reviewedAt ? "Reviewed" : "Not reviewed"}
              </span>
            </article>
          ))}
        </section>

        {reviewed && data.assignment.coach_feedback && (
          <section className="ui-card student-homework-results__feedback">
            <p>Coach feedback</p>
            <h2>{data.assignment.coach_feedback}</h2>
          </section>
        )}
        {!reviewed && <Pill className="student-homework-results__review-status">Waiting for coach review</Pill>}
        <ButtonLink href="/homework" variant="secondary" size="44">Back to homework</ButtonLink>
      </PageContainer>
    </main>
  );
}

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours} hr ${minutes} min`;
  return `${minutes} min`;
}