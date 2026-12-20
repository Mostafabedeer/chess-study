import Link from "next/link";
import { getStudentStudiesPageData } from "@/src/lib/data/students";
import { isUuid } from "@/src/lib/data/studies";
import { formatRelativeTime } from "@/src/lib/time";
import {
  ButtonLink,
  Card,
  EmptyState,
  PageContainer,
  PageHeader,
  Pill,
  SegmentedLinks,
  type PillCategory,
} from "@/src/components/ui";

export const instant = false;

export default async function MyStudiesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const [search, data] = await Promise.all([
    searchParams,
    getStudentStudiesPageData(),
  ]);
  const rawCategory = Array.isArray(search.category)
    ? search.category[0]
    : search.category;
  const hasLessons = data.studies.some((study) => study.kind === "lessons");
  const selectedCategory =
    rawCategory === "lessons" && hasLessons
      ? "lessons"
      : rawCategory &&
          isUuid(rawCategory) &&
          data.categories.some((category) => category.id === rawCategory)
        ? rawCategory
        : null;
  const studies = selectedCategory === "lessons"
    ? data.studies.filter((study) => study.kind === "lessons")
    : selectedCategory
    ? data.studies.filter((study) => study.categoryId === selectedCategory)
    : data.studies;

  const filters = [
    { label: "All", href: "/my-studies", active: !selectedCategory },
    ...(hasLessons
      ? [
          {
            label: "Lessons",
            href: "/my-studies?category=lessons",
            active: selectedCategory === "lessons",
          },
        ]
      : []),
    ...data.categories.map((category) => ({
      label: category.name,
      href: `/my-studies?category=${category.id}`,
      active: category.id === selectedCategory,
    })),
  ];

  return (
    <PageContainer width="1100" className="student-studies-page">
      <PageHeader
        title={
          <>
            <span className="student-studies-title__desktop">My studies</span>
            <span className="student-studies-title__phone">
              {data.studies.length === 0
                ? "My studies"
                : `Welcome back, ${data.studentName.split(/\s+/)[0]}.`}
            </span>
          </>
        }
        subtitle="Pick up where you left off."
        actions={
          data.categories.length > 0 || hasLessons ? (
            <SegmentedLinks label="Filter by category" options={filters} />
          ) : undefined
        }
      />

      {studies.length > 0 ? (
        <>
          <h2 className="student-study-list-heading">All studies</h2>
          <div className="student-study-grid">
            {studies.map((study) => (
              <Card key={study.id} as="article" className="student-study-card">
                <Link
                  href={`/my-studies/${study.id}/chapters`}
                  className="student-study-card__link"
                >
                  <div className="student-study-card__heading">
                    <Pill
                      category={getPillCategory(study.categoryName)}
                      className="student-study-card__category"
                    >
                      {study.kind === "lessons"
                        ? "Lessons"
                        : study.categoryName ?? "Uncategorized"}
                    </Pill>
                    {!study.lastViewedAt && (
                      <Pill className="student-study-card__new">New</Pill>
                    )}
                  </div>
                  <h2 className="student-study-card__title">{study.title}</h2>
                  <p className="student-study-card__meta">
                    {study.chapterCount}{" "}
                    {study.chapterCount === 1 ? "chapter" : "chapters"} ·{" "}
                    {study.lastViewedAt
                      ? `viewed ${formatRelativeTime(study.lastViewedAt)}`
                      : "new"}
                  </p>
                  <p className="student-study-card__mobile-meta">
                    {study.kind === "lessons"
                      ? "Lessons"
                      : study.categoryName ?? "Uncategorized"} · {study.chapterCount}{" "}
                    {study.chapterCount === 1 ? "chapter" : "chapters"}
                  </p>
                </Link>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          className="student-empty-state"
          title={
            data.studies.length === 0
              ? "No studies yet"
              : "No studies in this category"
          }
          description={
            data.studies.length === 0
              ? "Your coach has not shared a study with you. When they do, it will show up here."
              : "Choose another category to see your studies."
          }
          action={
            data.studies.length > 0 ? (
              <ButtonLink href="/my-studies" variant="secondary">
                Show all studies
              </ButtonLink>
            ) : undefined
          }
        />
      )}
    </PageContainer>
  );
}

function getPillCategory(category: string | null): PillCategory | undefined {
  const normalized = category?.toLowerCase();
  if (
    normalized === "opening" ||
    normalized === "tactics" ||
    normalized === "endgame" ||
    normalized === "middlegame" ||
    normalized === "strategy"
  ) {
    return normalized;
  }
  return undefined;
}
