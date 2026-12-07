import Link from "next/link";
import { getStudentStudiesPageData } from "@/src/lib/data/students";
import { isUuid } from "@/src/lib/data/studies";
import { formatRelativeTime } from "@/src/lib/time";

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
  const selectedCategory =
    rawCategory &&
    isUuid(rawCategory) &&
    data.categories.some((category) => category.id === rawCategory)
      ? rawCategory
      : null;
  const studies = selectedCategory
    ? data.studies.filter((study) => study.categoryId === selectedCategory)
    : data.studies;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <h1 className="text-[28px] font-semibold">My studies</h1>
      {data.categories.length > 0 && (
        <nav
          aria-label="Filter by category"
          className="mt-5 flex gap-2 overflow-x-auto pb-2"
        >
          <CategoryChip href="/my-studies" active={!selectedCategory} label="All" />
          {data.categories.map((category) => (
            <CategoryChip
              key={category.id}
              href={`/my-studies?category=${category.id}`}
              active={category.id === selectedCategory}
              label={category.name}
            />
          ))}
        </nav>
      )}

      {studies.length > 0 ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          {studies.map((study) => (
            <Link
              key={study.id}
              href={`/my-studies/${study.id}/chapters`}
              className="group min-h-44 rounded-xl border border-border bg-panel p-5 outline-none transition-colors hover:border-accent/60 focus-visible:ring-2 focus-visible:ring-accent"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                {study.categoryName ?? "Uncategorized"}
              </p>
              <h2 className="mt-3 text-lg font-semibold text-text group-hover:text-accent">
                {study.title}
              </h2>
              <p className="mt-2 text-sm text-text-muted">
                {study.chapterCount}{" "}
                {study.chapterCount === 1 ? "chapter" : "chapters"} · updated{" "}
                {formatRelativeTime(study.updatedAt)}
              </p>
              <p className="mt-3 text-sm text-text-soft">
                {study.lastViewedAt
                  ? `Last viewed ${formatRelativeTime(study.lastViewedAt)}`
                  : "New"}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="flex min-h-[55vh] flex-col items-center justify-center px-6 text-center">
          <h2 className="text-2xl font-semibold">
            {data.studies.length === 0 ? "No studies yet" : "No studies in this category"}
          </h2>
          <p className="mt-3 max-w-md text-text-muted">
            {data.studies.length === 0
              ? "Your coach has not shared a study with you."
              : "Choose another category to see your studies."}
          </p>
          {data.studies.length > 0 && (
            <Link
              href="/my-studies"
              className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-panel-2 px-5 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
            >
              Show all studies
            </Link>
          )}
        </div>
      )}
    </main>
  );
}

function CategoryChip({
  href,
  active,
  label,
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        active
          ? "border-accent bg-accent text-accent-text"
          : "border-border bg-panel-2 text-text-soft hover:text-text"
      }`}
    >
      {label}
    </Link>
  );
}
