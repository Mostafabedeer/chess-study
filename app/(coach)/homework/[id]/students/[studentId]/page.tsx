import { notFound } from "next/navigation";
import ChessBoard from "@/src/components/board/ChessBoard";
import HomeworkReviewForm from "@/src/components/coach/homework/HomeworkReviewForm";
import { Breadcrumbs, Card, PageContainer, PageHeader, Pill } from "@/src/components/ui";
import { getHomeworkStudentReviewData } from "@/src/lib/data/homework";

export default async function HomeworkStudentReviewPage({
  params,
}: {
  params: Promise<{ id: string; studentId: string }>;
}) {
  const { id, studentId } = await params;
  const data = await getHomeworkStudentReviewData(id, studentId);
  if (!data) notFound();
  const completed = data.submission.status === "completed" || data.submission.status === "reviewed";
  const reviewed = data.submission.status === "reviewed";

  return (
    <PageContainer className="homework-review-page">
      <Breadcrumbs items={[
        { label: "Homework", href: "/homework" },
        { label: data.homework.title, href: `/homework/${id}` },
        { label: data.student.name },
      ]} />
      <PageHeader
        title={`${data.student.name}’s work`}
        subtitle={data.homework.title}
      />
      <div className="homework-review-layout">
        <section className="homework-review-items" aria-label="Student work">
          {data.items.map((item, index) => (
            <Card key={item.id} className="homework-review-item">
              <div className="homework-review-item__heading">
                <span className="homework-review-item__number">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h2>{item.title}</h2>
                  <Pill>{item.type === "exercise" ? "Exercise" : "Chapter"}</Pill>
                </div>
              </div>
              {item.type === "exercise" ? (
                <div className="homework-review-exercise">
                  {item.finalFen && (
                    <div className="homework-review-board">
                      <ChessBoard
                        fen={item.finalFen}
                        symbolsHostId={`homework-review-${item.id}`}
                        viewOnly
                        showCoordinates
                      />
                    </div>
                  )}
                  <div className="homework-review-exercise__details">
                    <Pill className={`homework-status-pill homework-status-pill--${item.status === "solved" ? "complete" : item.status === "gave_up" ? "overdue" : "muted"}`}>
                      {item.status === "solved" ? "Solved" : item.status === "gave_up" ? "Showed solution" : item.status === "not_started" ? "Not started" : "In progress"}
                    </Pill>
                    <p>{item.moves.length ? `Line played: ${item.moves.join(" · ")}` : "No accepted moves recorded."}</p>
                    <dl>
                      <div><dt>Tries</dt><dd>{item.tries || "—"}</dd></div>
                      <div><dt>Wrong moves</dt><dd>{item.wrongMoves}</dd></div>
                      <div><dt>Hints</dt><dd>{item.hintsUsed}</dd></div>
                      <div><dt>Time</dt><dd>{formatDuration(item.timeSpentSeconds)}</dd></div>
                    </dl>
                  </div>
                </div>
              ) : (
                <p className="homework-chapter-review-state">
                  {item.reviewedAt
                    ? `Chapter reviewed ${formatDate(item.reviewedAt)}`
                    : "Chapter has not been marked as reviewed."}
                </p>
              )}
            </Card>
          ))}
        </section>
        <aside>
          <Card className="homework-review-feedback-card">
            <div className="homework-section-heading">
              <div>
                <h2>Coach feedback</h2>
                <p>{reviewed ? "Reviewed submission" : completed ? "Leave a note for the student." : "This student has not completed the homework yet."}</p>
              </div>
              {reviewed && <Pill className="homework-status-pill homework-status-pill--complete">Reviewed</Pill>}
            </div>
            <HomeworkReviewForm
              homeworkId={id}
              studentId={studentId}
              initialFeedback={data.submission.feedback}
              completed={completed}
              reviewed={reviewed}
            />
          </Card>
        </aside>
      </div>
    </PageContainer>
  );
}

function formatDuration(seconds: number): string {
  if (seconds <= 0) return "—";
  const minutes = Math.floor(seconds / 60);
  return minutes < 1 ? "< 1 min" : `${minutes} min`;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}