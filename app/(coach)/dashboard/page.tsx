import Link from "next/link";
import {
  Button,
  ButtonLink,
  Card,
  PageContainer,
  PageHeader,
} from "@/src/components/ui";
import ActiveSessionBanner from "@/src/components/coach/ActiveSessionBanner";
import SessionStartDialog from "@/src/components/coach/SessionStartDialog";
import SiteFooter from "@/src/components/SiteFooter";
import { getCoachDashboardPageData } from "@/src/lib/data/dashboard";
import { getCoachActiveLiveSession } from "@/src/lib/data/live-sessions";

export const instant = false;

export default async function DashboardPage() {
  const [data, activeSession] = await Promise.all([
    getCoachDashboardPageData(),
    getCoachActiveLiveSession(),
  ]);
  const latestQuestion = data.recentComments[0];

  return (
    <>
      <PageContainer width="1100" className="coach-dashboard-page">
      <PageHeader
        title="Good morning, Coach"
        subtitle="Your studies, students and questions in one place."
      />

      <ActiveSessionBanner session={activeSession} />

      <Card className="coach-dashboard-today">
        <div className="coach-dashboard-today__heading">
          <div>
            <h2>Today</h2>
            <p>{data.newCommentCount} things need you</p>
          </div>
        </div>
        <ul className="coach-dashboard-actions">
          <li className="coach-dashboard-action coach-dashboard-action--highlight">
            <span className="coach-dashboard-action__icon" aria-hidden="true">?</span>
            <div className="coach-dashboard-action__content">
              <strong>{data.newCommentCount} new questions</strong>
              <span>
                {latestQuestion
                  ? `${latestQuestion.studentName} asked about ${formatMove(latestQuestion.ply, latestQuestion.san)}`
                  : "No unanswered student questions"}
              </span>
            </div>
            <ButtonLink href="/comments" variant="primary" size="44">
              {data.newCommentCount > 0 ? "Reply" : "View comments"}
            </ButtonLink>
          </li>
          <li className="coach-dashboard-action">
            <span className="coach-dashboard-action__icon" aria-hidden="true">E</span>
            <div className="coach-dashboard-action__content">
              <strong>Continue editing</strong>
              <span>
                {data.latestStudy
                  ? `${data.latestStudy.title}${data.latestChapter ? ` · ${data.latestChapter.title}` : ""}`
                  : "Create your first study"}
              </span>
            </div>
            {data.latestStudy ? (
              <ButtonLink
                href={`/studies/${data.latestStudy.id}/edit${
                  data.latestChapter ? `?chapter=${data.latestChapter.id}` : ""
                }`}
                variant="ghost"
                size="44"
                className="coach-dashboard-action__link"
                aria-label="Continue editing the latest study"
              >
                <span aria-hidden="true">›</span>
              </ButtonLink>
            ) : (
              <ButtonLink
                href="/studies"
                variant="ghost"
                size="44"
                className="coach-dashboard-action__link"
              >
                Create study <span aria-hidden="true">›</span>
              </ButtonLink>
            )}
          </li>
          <li className="coach-dashboard-action">
            <span className="coach-dashboard-action__icon" aria-hidden="true">S</span>
            <div className="coach-dashboard-action__content">
              <strong>Start a session</strong>
              <span>
                {data.latestStudy ? "Pick a student and a study" : "Create a study first"}
              </span>
            </div>
            {data.latestStudy ? (
              <SessionStartDialog
                studies={[
                  {
                    id: data.latestStudy.id,
                    title: data.latestStudy.title,
                    chapterId: data.latestChapter?.id,
                  },
                ]}
                students={data.sessionStudents}
                activeSession={activeSession}
                triggerLabel="Start session"
              />
            ) : (
              <Button disabled variant="ghost" size="44" className="coach-dashboard-action__link">
                <span aria-hidden="true">›</span>
              </Button>
            )}
          </li>
        </ul>
      </Card>

      <Card className="coach-dashboard-today">
        <div className="coach-dashboard-today__heading">
          <div>
            <h2>Homework</h2>
            <p>Keep track of work between lessons.</p>
          </div>
          <ButtonLink href="/homework/new" variant="secondary" size="44">New homework</ButtonLink>
        </div>
        <div className="coach-dashboard-homework__metrics">
          <DashboardTile
            label="Overdue"
            count={data.homeworkSummary.overdue}
            href="/homework?tab=active"
          />
          <DashboardTile
            label="Due soon"
            count={data.homeworkSummary.dueSoon}
            href="/homework?tab=active"
          />
          <DashboardTile
            label="Needs review"
            count={data.homeworkSummary.needsReview}
            href="/homework?tab=needs-review"
          />
        </div>
      </Card>

      <div className="coach-dashboard-stats">
        <DashboardTile
          label='Studies'
          count={data.studyCount}
          href='/studies'
        />
        <DashboardTile
          label='Students'
          count={data.studentCount}
          href='/students'
        />
        <DashboardTile label='Games' count={data.gamesCount} href='/games' />
        <DashboardTile
          label='New student comments'
          count={data.newCommentCount}
          href='/comments'
        />
      </div>

      <Card className="coach-dashboard-comments">
          <div className='coach-dashboard-comments__heading'>
            <h2>Recent student comments</h2>
            <Link
              href='/comments'
              className='min-h-11 inline-flex items-center text-sm text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent'
            >
              View all
            </Link>
          </div>
          {data.recentComments.length > 0 ? (
            <ul className='coach-dashboard-comments__list'>
              {data.recentComments.map((comment) => (
                <li key={comment.id}>
                  <Link
                    href='/comments'
                    className='coach-dashboard-comment'
                  >
                    <p className='coach-dashboard-comment__meta'>
                      <span className='font-semibold text-text'>
                        {comment.studentName}
                      </span>{" "}
                      on {comment.studyTitle},{" "}
                      {formatMove(comment.ply, comment.san)}
                    </p>
                    <p className='coach-dashboard-comment__body'>
                      {comment.body}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className='coach-dashboard-comments__empty'>No new comments.</p>
          )}
      </Card>
      </PageContainer>
      <SiteFooter />
    </>
  );
}

function DashboardTile({
  label,
  count,
  href,
}: {
  label: string;
  count: number;
  href: string;
}) {
  return (
    <Link
      href={href}
      className='ui-card coach-dashboard-stat'
    >
      <span className="coach-dashboard-stat__count">{count}</span>
      <span className="coach-dashboard-stat__label">{label}</span>
    </Link>
  );
}

function formatMove(ply: number | null, san: string | null) {
  if (ply === null || !san) return "a position";
  const moveNumber = Math.ceil(ply / 2);
  return `${moveNumber}${ply % 2 === 0 ? "..." : "."}${san}`;
}
