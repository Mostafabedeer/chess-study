import Link from "next/link";
import ActiveSessionBanner from "@/src/components/coach/ActiveSessionBanner";
import {
  ManageCategoriesDialog,
  NewStudyDialog,
} from "@/src/components/coach/studies/StudiesDialogs";
import {
  ButtonLink,
  Card,
  EmptyState,
  PageContainer,
  PageHeader,
  SegmentedLinks,
} from "@/src/components/ui";
import { getStudiesPageData, isUuid } from "@/src/lib/data/studies";
import { getCoachActiveLiveSession } from "@/src/lib/data/live-sessions";

export const instant = false;

export default async function StudiesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const [{ category: rawCategory }, data, activeSession] = await Promise.all([
    searchParams,
    getStudiesPageData(),
    getCoachActiveLiveSession(),
  ]);
  const requestedCategory = Array.isArray(rawCategory)
    ? rawCategory[0]
    : rawCategory;
  const selectedCategory =
    requestedCategory &&
    isUuid(requestedCategory) &&
    data.categories.some((category) => category.id === requestedCategory)
      ? requestedCategory
      : null;
  const liveLessons = data.studies.filter((study) => study.kind === "lessons");
  const libraryStudies = data.studies.filter((study) => study.kind !== "lessons");
  const studies = selectedCategory
    ? libraryStudies.filter((study) => study.category_id === selectedCategory)
    : libraryStudies;
  const categoryOptions = [
    { label: "All", href: "/studies", active: !selectedCategory },
    ...data.categories.map((category) => ({
      label: category.name,
      href: `/studies?category=${category.id}`,
      active: category.id === selectedCategory,
    })),
  ];

  return (
    <PageContainer width="1100" className="coach-studies-page">
      <PageHeader
        title="Studies"
        subtitle={`${data.studies.length} ${data.studies.length === 1 ? "study" : "studies"} in your library`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/board-editor" variant="secondary" size="44">
              Board editor
            </ButtonLink>
            <ManageCategoriesDialog
              categories={data.categories}
              demoMode={process.env.NEXT_PUBLIC_DEMO_MODE === "true"}
            />
          </div>
        }
      />

      <ActiveSessionBanner session={activeSession} />

      {studies.length > 0 || (!selectedCategory && liveLessons.length > 0) ? (
        <Card className="coach-studies-card">
          <div className="coach-studies-card__heading">
            <h2>Your studies</h2>
            <div className="coach-studies-card__controls">
              <SegmentedLinks label="Filter by category" options={categoryOptions} />
              <NewStudyDialog categories={data.categories} />
            </div>
          </div>
          {studies.length > 0 ? (
            <ul className="coach-study-list">
              {studies.map((study) => (
                <li key={study.id}>
                  <Link href={`/studies/${study.id}`} className="coach-study-row">
                    <span className="coach-study-board" aria-hidden="true">
                      {Array.from({ length: 16 }, (_, index) => (
                        <span
                          key={index}
                          className={
                            (Math.floor(index / 4) + index) % 2 === 0
                              ? "coach-study-board__light"
                              : "coach-study-board__dark"
                          }
                        />
                      ))}
                    </span>
                    <span className="coach-study-row__content">
                      <span className="coach-study-row__category">
                        {study.categoryName ?? "Uncategorized"}
                      </span>
                      <strong className="coach-study-row__title">{study.title}</strong>
                      <span className="coach-study-row__meta">
                        {study.chapterCount} {study.chapterCount === 1 ? "chapter" : "chapters"}
                        <span aria-hidden="true"> · </span>
                        {study.studentCount} {study.studentCount === 1 ? "student" : "students"}
                      </span>
                    </span>
                    <span className="coach-study-row__chevron" aria-hidden="true">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 pb-5 text-sm text-text-muted">No regular studies yet.</p>
          )}
        </Card>
      ) : (
        <EmptyState
          className="coach-studies-empty"
          title={data.studies.length === 0 ? "No studies yet" : "No studies in this category"}
          description={
            data.studies.length === 0
              ? "Create your first study to start teaching."
              : "Choose another category or clear the current filter."
          }
          action={
            data.studies.length === 0 ? (
              <NewStudyDialog categories={data.categories} />
            ) : (
              <ButtonLink href="/studies" variant="secondary" size="46">
                Clear filter
              </ButtonLink>
            )
          }
        />
      )}

      {liveLessons.length > 0 && (
        <Card className="coach-studies-card">
          <div className="coach-studies-card__heading">
            <h2>Live lessons</h2>
          </div>
          <ul className="coach-study-list">
            {liveLessons.map((study) => (
              <li key={study.id}>
                <Link href={`/studies/${study.id}`} className="coach-study-row">
                  <span className="coach-study-board" aria-hidden="true">
                    {Array.from({ length: 16 }, (_, index) => (
                      <span
                        key={index}
                        className={
                          (Math.floor(index / 4) + index) % 2 === 0
                            ? "coach-study-board__light"
                            : "coach-study-board__dark"
                        }
                      />
                    ))}
                  </span>
                  <span className="coach-study-row__content">
                    <span className="coach-study-row__category">Lessons</span>
                    <strong className="coach-study-row__title">
                      {study.studentName || "Student"}
                    </strong>
                    <span className="coach-study-row__meta">
                      {study.chapterCount} {study.chapterCount === 1 ? "chapter" : "chapters"}
                      {activeSession?.studyId === study.id && (
                        <>
                          <span aria-hidden="true"> · </span>
                          Live now
                        </>
                      )}
                    </span>
                  </span>
                  <span className="coach-study-row__chevron" aria-hidden="true">›</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </PageContainer>
  );
}
