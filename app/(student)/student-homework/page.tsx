import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { EmptyState, PageContainer, PageHeader, Pill, ProgressRing } from "@/src/components/ui";
import { ButtonLink } from "@/src/components/ui/Button";
import { formatHomeworkDueDate } from "@/src/lib/homework/dates";
import { getStudentHomeworkListData, type StudentHomeworkListEntry } from "@/src/lib/data/homework-student";

export default function StudentHomeworkPage() {
  return (
    <Suspense fallback={<HomeworkListFallback />}>
      <StudentHomeworkContent />
    </Suspense>
  );
}

async function StudentHomeworkContent() {
  await io();
  const { active, completed } = await getStudentHomeworkListData();

  return (
    <main className="student-homework-page">
      <PageContainer>
        <PageHeader
          title="Homework"
          subtitle="Work from your coach, between lessons."
        />
        <section className="student-homework-section" aria-labelledby="student-homework-active-title">
          <div className="student-homework-section__heading">
            <h2 id="student-homework-active-title">Active</h2>
            <span>{active.length}</span>
          </div>
          {active.length ? (
            <div className="student-homework-grid">
              {active.map((homework) => <HomeworkCard key={homework.id} homework={homework} />)}
            </div>
          ) : (
            <EmptyState
              title="No homework right now"
              description="New homework from your coach will show up here."
            />
          )}
        </section>

        <section className="student-homework-section" aria-labelledby="student-homework-completed-title">
          <div className="student-homework-section__heading">
            <h2 id="student-homework-completed-title">Completed</h2>
            <span>{completed.length}</span>
          </div>
          {completed.length ? (
            <div className="student-homework-grid">
              {completed.map((homework) => <HomeworkCard key={homework.id} homework={homework} />)}
            </div>
          ) : (
            <p className="student-homework-muted">Completed homework and scores will appear here.</p>
          )}
        </section>
      </PageContainer>
    </main>
  );
}

function HomeworkListFallback() {
  return (
    <main className="student-homework-page">
      <PageContainer>
        <PageHeader title="Homework" subtitle="Work from your coach, between lessons." />
        <p className="student-homework-muted" role="status">Loading homework…</p>
      </PageContainer>
    </main>
  );
}

function HomeworkCard({ homework }: { homework: StudentHomeworkListEntry }) {
  const completed = homework.status === "completed" || homework.status === "reviewed";
  const statusLabel = completed
    ? homework.completedLate ? "Completed late" : "Completed"
    : homework.overdue ? "Overdue" : homework.dueSoon ? "Due soon" : homework.isNew ? "New" : "In progress";
  const itemCount = [
    homework.exercisesCount ? `${homework.exercisesCount} ${plural(homework.exercisesCount, "exercise")}` : "",
    homework.chaptersCount ? `${homework.chaptersCount} ${plural(homework.chaptersCount, "chapter")}` : "",
  ].filter(Boolean).join(" · ");
  const href = completed
    ? `/homework/${homework.id}/results`
    : `/homework/${homework.id}/play`;

  return (
    <article className={`ui-card student-homework-card${homework.dueSoon ? " student-homework-card--due" : ""}`}>
      <div className="student-homework-card__topline">
        <Pill className={`student-homework-status student-homework-status--${completed ? "complete" : homework.overdue ? "overdue" : homework.isNew ? "new" : "active"}`}>
          {statusLabel}
        </Pill>
        <ProgressRing
          value={homework.doneCount}
          max={Math.max(homework.itemsCount, 1)}
          label={`${homework.doneCount} of ${homework.itemsCount} homework items complete`}
          displayLabel={`${homework.doneCount}/${homework.itemsCount}`}
        />
      </div>
      <h3 className="student-homework-card__title">
        <Link href={href}>{homework.title}</Link>
      </h3>
      <p className="student-homework-card__meta">
        {itemCount || "No items"} · From your coach
      </p>
      <p className="student-homework-card__due">
        {homework.dueAt
          ? `Due ${formatHomeworkDueDate(homework.dueAt, homework.dueTimezone)}`
          : "No due date"}
      </p>
      {completed && (
        <p className="student-homework-card__score">
          Score <strong>{homework.score === null ? "—" : `${homework.score}%`}</strong>
        </p>
      )}
      <ButtonLink href={href} size="44" className="student-homework-card__action">
        {completed ? "View results" : homework.isNew ? "Start homework" : "Continue"}
      </ButtonLink>
    </article>
  );
}

function plural(count: number, singular: string) {
  return count === 1 ? singular : `${singular}s`;
}