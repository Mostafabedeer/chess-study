import { notFound } from "next/navigation";
import HomeworkReminderButton from "@/src/components/coach/homework/HomeworkReminderButton";
import {
  Breadcrumbs,
  ButtonLink,
  Card,
  EmptyState,
  PageContainer,
  PageHeader,
  Pill,
  ProgressBar,
} from "@/src/components/ui";
import { formatHomeworkDueDate } from "@/src/lib/homework/dates";
import { getHomeworkProgressData } from "@/src/lib/data/homework";

export default async function HomeworkProgressPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getHomeworkProgressData(id);
  if (!data) notFound();
  const completeCount = data.students.filter((student) =>
    student.status === "completed" || student.status === "reviewed",
  ).length;
  const needsReviewCount = data.students.filter((student) => student.needsReview).length;
  const overdue = data.students.some((student) => student.overdue);
  const exercises = data.items.filter((item) => item.type === "exercise");

  return (
    <PageContainer className="homework-progress-page">
      <Breadcrumbs items={[
        { label: "Homework", href: "/homework" },
        { label: data.homework.title },
      ]} />
      <PageHeader
        title={data.homework.title}
        subtitle={data.homework.instructions || "Student progress and exercise results."}
        actions={(
          <div className="homework-progress-actions">
            <ButtonLink href={`/homework/${id}/edit`} variant="secondary">Edit homework</ButtonLink>
            <HomeworkReminderButton homeworkId={id} allStudents />
          </div>
        )}
      />

      <section className="homework-overview-grid" aria-label="Homework overview">
        <Card className="homework-overview-card">
          <span>Due date</span>
          <Pill className={`homework-status-pill ${overdue ? "homework-status-pill--overdue" : "homework-status-pill--on-track"}`}>
            {formatHomeworkDueDate(data.homework.dueAt, data.homework.dueTimezone)}
          </Pill>
          {overdue && <span>Some students are overdue</span>}
        </Card>
        <Card className="homework-overview-card">
          <span>Students done</span>
          <strong>{completeCount} / {data.students.length}</strong>
          <ProgressBar value={completeCount} max={Math.max(data.students.length, 1)} label="Students who completed homework" />
        </Card>
        <Card className="homework-overview-card">
          <span>Needs review</span>
          <strong>{needsReviewCount}</strong>
          <span>Completed submissions awaiting feedback</span>
        </Card>
      </section>

      {data.hardestExercise && (
        <Card className="homework-insight-card">
          <span className="homework-insight-card__eyebrow">Coach insight</span>
          <div>
            <h2>{data.hardestExercise.title} was the hardest exercise</h2>
            <p>
              {data.hardestExercise.solvedFirstTry} of {data.hardestExercise.attempted} students who attempted it solved it on the first try.
            </p>
          </div>
          <ButtonLink href={`/exercises/${data.hardestExercise.exerciseId}/edit`} variant="secondary" size="40">
            Open exercise
          </ButtonLink>
        </Card>
      )}

      {exercises.length > 0 && (
        <section className="homework-first-try-section" aria-labelledby="homework-first-try-title">
          <div className="homework-section-heading">
            <div>
              <h2 id="homework-first-try-title">Exercise results</h2>
              <p>Students who solved each exercise without a wrong move.</p>
            </div>
          </div>
          <div className="homework-first-try-grid">
            {exercises.map((exercise) => (
              <Card key={exercise.id} className="homework-first-try-card">
                <span>{exercise.title}</span>
                <strong>{exercise.firstTryRate === null ? "—" : `${exercise.firstTryRate}%`}</strong>
                <span>{exercise.solvedFirstTry} of {exercise.attempted} attempted students first try</span>
                <ProgressBar
                  value={exercise.firstTryRate ?? 0}
                  label={`${exercise.title} first-try completion`}
                />
              </Card>
            ))}
          </div>
        </section>
      )}

      <Card className="homework-progress-table-card">
        <div className="homework-section-heading homework-progress-table-heading">
          <div>
            <h2>Student progress</h2>
            <p>{data.students.length} assigned {data.students.length === 1 ? "student" : "students"}</p>
          </div>
        </div>
        {data.students.length ? (
          <div className="homework-table-scroll">
            <table className="homework-progress-table">
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col">Status</th>
                  <th scope="col">Progress</th>
                  <th scope="col">Score</th>
                  <th scope="col">Time spent</th>
                  <th scope="col">Last activity</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((student) => {
                  const complete = student.status === "completed" || student.status === "reviewed";
                  const statusClass = student.needsReview
                    ? "homework-status-pill--review"
                    : student.overdue
                      ? "homework-status-pill--overdue"
                      : complete
                        ? "homework-status-pill--complete"
                        : "homework-status-pill--muted";
                  return (
                    <tr key={student.studentId}>
                      <td><strong>{student.studentName}</strong></td>
                      <td>
                        <Pill className={`homework-status-pill ${statusClass}`}>{student.statusLabel}</Pill>
                      </td>
                      <td>
                        <span className="homework-table-progress-label">{student.doneCount} of {student.totalCount} items</span>
                        <ProgressBar value={student.doneCount} max={Math.max(student.totalCount, 1)} label={`${student.studentName} homework progress`} />
                      </td>
                      <td>{student.score === null ? "—" : `${student.score}%`}</td>
                      <td>{formatDuration(student.timeSpentSeconds)}</td>
                      <td>{formatActivity(student.lastActivity, data.homework.dueTimezone)}</td>
                      <td className="homework-row-action">
                        {complete ? (
                          <ButtonLink
                            href={`/homework/${id}/students/${student.studentId}`}
                            variant="secondary"
                            size="40"
                          >
                            Review
                          </ButtonLink>
                        ) : (
                          <HomeworkReminderButton homeworkId={id} studentId={student.studentId} />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No students assigned"
            description="Edit this homework to choose students."
            action={<ButtonLink href={`/homework/${id}/edit`} variant="secondary">Edit homework</ButtonLink>}
          />
        )}
        {data.homework.lastRemindedAt && (
          <p className="homework-reminder-summary" role="status">
            Last reminder recorded {formatActivity(data.homework.lastRemindedAt, data.homework.dueTimezone)}. No email was sent.
          </p>
        )}
      </Card>
    </PageContainer>
  );
}

function formatDuration(seconds: number): string {
  if (seconds <= 0) return "—";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 1) return "< 1 min";
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes} min`;
}

function formatActivity(value: string | null, timeZone: string): string {
  if (!value) return "Never";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Never";
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}