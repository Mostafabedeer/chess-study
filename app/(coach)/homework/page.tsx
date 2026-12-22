import Link from "next/link";
import { EmptyState, PageContainer, PageHeader, Pill, ProgressBar, SegmentedLinks } from "@/src/components/ui";
import { ButtonLink } from "@/src/components/ui/Button";
import { formatHomeworkDueDate } from "@/src/lib/homework/dates";
import type { HomeworkTab } from "@/src/lib/homework/stats";
import { getHomeworkListData } from "@/src/lib/data/homework";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function HomeworkPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = await searchParams;
  const requestedTab = firstParam(search.tab);
  const tab: HomeworkTab = requestedTab === "needs-review" || requestedTab === "past"
    ? requestedTab
    : "active";
  const { rows, counts } = await getHomeworkListData(tab);

  return (
    <PageContainer className="homework-list-page">
      <PageHeader
        title="Homework"
        subtitle="Assign work between lessons and see who has done it."
        actions={<ButtonLink href="/homework/new" size="46">New homework</ButtonLink>}
      />
      <SegmentedLinks
        label="Homework status"
        options={[
          { label: `Active · ${counts.active}`, href: "/homework?tab=active", active: tab === "active" },
          { label: `Needs review · ${counts.needsReview}`, href: "/homework?tab=needs-review", active: tab === "needs-review" },
          { label: `Past · ${counts.past}`, href: "/homework?tab=past", active: tab === "past" },
        ]}
      />

      {rows.length ? (
        <div className="ui-card homework-list-card">
          {rows.map((row) => {
            const details = [
              `${row.exercisesCount} ${row.exercisesCount === 1 ? "exercise" : "exercises"}`,
              ...(row.chaptersCount ? [`${row.chaptersCount} ${row.chaptersCount === 1 ? "chapter" : "chapters"}`] : []),
              row.dueAt ? `due ${formatHomeworkDueDate(row.dueAt, row.dueTimezone)}` : "No due date",
            ].join(" · ");
            const progressMax = Math.max(row.studentsCount, 1);
            return (
              <Link
                href={row.isDraft ? `/homework/${row.id}/edit` : `/homework/${row.id}`}
                key={row.id}
                className="homework-list-row"
                aria-label={`${row.title}. ${details}. ${row.completeCount} of ${row.studentsCount} students done. ${row.statusLabel}.`}
              >
                <span className="homework-list-row__main">
                  <strong>{row.title}</strong>
                  <span>{details}</span>
                </span>
                <span className="homework-list-row__progress">
                  <span>{row.completeCount} of {row.studentsCount} students done</span>
                  <ProgressBar
                    value={row.completeCount}
                    max={progressMax}
                    label={`${row.title} students completed`}
                  />
                </span>
                <Pill className={`homework-status-pill ${row.overdueCount > 0 ? "homework-status-pill--overdue" : row.isDraft ? "homework-status-pill--draft" : row.statusLabel === "Not started" ? "homework-status-pill--muted" : "homework-status-pill--on-track"}`}>
                  {row.statusLabel}
                </Pill>
                <span className="homework-row-chevron" aria-hidden="true">›</span>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title={tab === "needs-review" ? "Nothing to review" : tab === "past" ? "No past homework" : "No active homework"}
          description={tab === "needs-review"
            ? "Completed student submissions will appear here."
            : tab === "past"
              ? "Completed or archived homework will appear here."
              : "Create homework and assign exercises or chapters to your students."}
          action={tab === "active"
            ? <ButtonLink href="/homework/new">New homework</ButtonLink>
            : undefined}
        />
      )}
    </PageContainer>
  );
}

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}