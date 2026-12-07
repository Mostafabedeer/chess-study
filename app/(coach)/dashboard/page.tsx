import Link from "next/link";
import { getCoachDashboardPageData } from "@/src/lib/data/dashboard";

export const instant = false;

export default async function DashboardPage() {
  const data = await getCoachDashboardPageData();

  return (
    <main className='mx-auto max-w-[1600px] px-4 py-8 sm:px-6'>
      <h1 className='text-[28px] font-semibold'>Dashboard</h1>
      <div className='mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4'>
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

      <div className='mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]'>
        <section className='rounded-xl border border-border bg-panel p-5'>
          <div className='flex items-center justify-between border-b border-border pb-3'>
            <h2 className='text-lg sm:text-xl font-semibold'>
              Recent student comments
            </h2>
            <Link
              href='/comments'
              className='min-h-11 inline-flex items-center text-xs sm:text-sm text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent'
            >
              View all
            </Link>
          </div>
          {data.recentComments.length > 0 ? (
            <ul className='divide-y divide-border'>
              {data.recentComments.map((comment) => (
                <li key={comment.id} className='py-4'>
                  <Link
                    href='/comments'
                    className='block rounded outline-none focus-visible:ring-2 focus-visible:ring-accent'
                  >
                    <p className='text-sm text-text-muted'>
                      <span className='font-semibold text-text'>
                        {comment.studentName}
                      </span>{" "}
                      on {comment.studyTitle},{" "}
                      {formatMove(comment.ply, comment.san)}
                    </p>
                    <p className='mt-1 whitespace-pre-wrap break-words text-text-soft'>
                      {comment.body}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className='py-6 text-text-muted'>No new comments.</p>
          )}
        </section>

        <section className='rounded-xl border border-border bg-panel p-5'>
          <h2 className='text-xl font-semibold'>Continue editing</h2>
          {data.latestStudy ? (
            <>
              <p className='mt-4 text-text-soft'>
                {data.latestStudy.title}
                {data.latestChapter && `, ${data.latestChapter.title}`}
              </p>
              {data.latestChapter ? (
                <Link
                  href={`/studies/${data.latestStudy.id}/edit?chapter=${data.latestChapter.id}`}
                  className='mt-4 flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent'
                >
                  Open editor
                </Link>
              ) : (
                <Link
                  href={`/studies/${data.latestStudy.id}/edit`}
                  className='mt-4 flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent'
                >
                  Open editor
                </Link>
              )}
            </>
          ) : (
            <div className='mt-4 rounded-lg border border-dashed border-border p-4'>
              <p className='text-sm text-text-muted'>
                You have not created a study yet.
              </p>
              <Link
                href='/studies'
                className='mt-3 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent'
              >
                Create your first study
              </Link>
            </div>
          )}
          {data.latestStudy && (
            <Link
              href={`/session/${data.latestStudy.id}${
                data.latestChapter ? `?chapter=${data.latestChapter.id}` : ""
              }`}
              className='mt-3 flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent'
            >
              Start a session
            </Link>
          )}
          {!data.latestStudy && (
            <button
              type='button'
              disabled
              title='Create a study before starting a session.'
              className='mt-3 min-h-11 w-full rounded-lg bg-panel-2 px-4 text-text-soft outline-none disabled:cursor-not-allowed disabled:opacity-70'
            >
              Start a session
            </button>
          )}
        </section>
      </div>
    </main>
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
      className='rounded-xl border border-border bg-panel p-4 outline-none hover:border-accent focus-visible:ring-2 focus-visible:ring-accent sm:p-5'
    >
      <p className='text-3xl font-semibold'>{count}</p>
      <p className='mt-2 text-sm text-text-muted'>{label}</p>
    </Link>
  );
}

function formatMove(ply: number | null, san: string | null) {
  if (ply === null || !san) return "a position";
  const moveNumber = Math.ceil(ply / 2);
  return `${moveNumber}${ply % 2 === 0 ? "..." : "."}${san}`;
}
