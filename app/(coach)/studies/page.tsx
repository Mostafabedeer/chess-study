import Link from "next/link";
import {
  ManageCategoriesDialog,
  NewStudyDialog,
} from "@/src/components/coach/studies/StudiesDialogs";
import { getStudiesPageData, isUuid } from "@/src/lib/data/studies";

export const instant = false;

export default async function StudiesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const [{ category: rawCategory }, data] = await Promise.all([
    searchParams,
    getStudiesPageData(),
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
  const studies = selectedCategory
    ? data.studies.filter((study) => study.category_id === selectedCategory)
    : data.studies;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] font-semibold">Studies</h1>
        <div className="flex flex-wrap gap-3">
          <ManageCategoriesDialog
            categories={data.categories}
            demoMode={process.env.NEXT_PUBLIC_DEMO_MODE === "true"}
          />
          <NewStudyDialog categories={data.categories} />
        </div>
      </div>

      <nav
        aria-label="Filter by category"
        className="mt-6 flex gap-2 overflow-x-auto pb-2"
      >
        <CategoryChip
          href="/studies"
          active={!selectedCategory}
          label="All"
        />
        {data.categories.map((category) => (
          <CategoryChip
            key={category.id}
            href={`/studies?category=${category.id}`}
            active={category.id === selectedCategory}
            label={category.name}
          />
        ))}
      </nav>

      {studies.length > 0 ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {studies.map((study) => (
            <Link
              key={study.id}
              href={`/studies/${study.id}/edit`}
              className="group rounded-xl border border-border bg-panel p-5 outline-none transition-colors hover:border-accent/60 focus-visible:ring-2 focus-visible:ring-accent"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                {study.categoryName ?? "Uncategorized"}
              </p>
              <h2 className="mt-3 text-lg font-semibold text-text group-hover:text-accent">
                {study.title}
              </h2>
              <p className="mt-2 text-sm text-text-muted">
                {study.chapterCount}{" "}
                {study.chapterCount === 1 ? "chapter" : "chapters"} ·{" "}
                {study.studentCount}{" "}
                {study.studentCount === 1 ? "student" : "students"}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-border bg-panel px-6 py-12 text-center">
          <h2 className="text-xl font-semibold">
            {data.studies.length === 0
              ? "No studies yet"
              : "No studies in this category"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-text-muted">
            {data.studies.length === 0
              ? "Create a study to start organizing your chess lessons."
              : "Choose another category or clear the current filter."}
          </p>
          {data.studies.length === 0 ? (
            <div className="mt-5 flex justify-center">
              <NewStudyDialog categories={data.categories} />
            </div>
          ) : (
            <Link
              href="/studies"
              className="mt-5 inline-flex h-11 items-center rounded-lg bg-panel-2 px-5 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
            >
              Clear filter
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
