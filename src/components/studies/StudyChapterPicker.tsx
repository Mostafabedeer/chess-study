import {
  Breadcrumbs,
  ButtonLink,
  Card,
  ChapterList,
  EmptyState,
  PageContainer,
  PageHeader,
  Skeleton,
} from "@/src/components/ui";

interface Chapter {
  id: string;
  title: string;
  moveCount: number | null;
}

export default function StudyChapterPicker({
  studyTitle,
  backHref,
  backLabel,
  chapters,
  chapterHref,
  emptyMessage,
  emptyAction,
}: {
  studyTitle: string;
  backHref: string;
  backLabel: string;
  chapters: Chapter[];
  chapterHref: (chapterId: string) => string;
  emptyMessage: string;
  emptyAction?: { href: string; label: string };
}) {
  return (
    <PageContainer width="780" className="student-chapters-page">
      <Breadcrumbs
        items={[
          { label: backLabel, href: backHref },
          { label: studyTitle },
        ]}
      />
      <PageHeader
        title={studyTitle}
        subtitle={`Choose a chapter to open. · ${chapters.length} ${chapters.length === 1 ? "chapter" : "chapters"}`}
      />

      {chapters.length > 0 ? (
        <Card as="section" className="student-study-chapters-card">
          <nav aria-label={`Chapters in ${studyTitle}`}>
            <ChapterList
              items={chapters.map((chapter, index) => ({
                number: index + 1,
                title: chapter.title,
                meta:
                  chapter.moveCount === null
                    ? "Move count unavailable"
                    : `${chapter.moveCount} ${chapter.moveCount === 1 ? "move" : "moves"}`,
                href: chapterHref(chapter.id),
              }))}
            />
          </nav>
        </Card>
      ) : (
        <EmptyState
          className="student-chapters-empty"
          title="No chapters yet"
          description={emptyMessage}
          action={
            emptyAction ? (
              <ButtonLink href={emptyAction.href}>{emptyAction.label}</ButtonLink>
            ) : undefined
          }
        />
      )}
    </PageContainer>
  );
}

export function StudyChapterPickerFallback() {
  return (
    <PageContainer
      width="780"
      className="student-chapters-page"
      aria-busy="true"
      aria-label="Loading study chapters"
    >
      <Skeleton width="150px" height="16px" label="Loading breadcrumb" />
      <Skeleton width="min(72%, 440px)" height="48px" className="mt-6" />
      <Skeleton width="240px" height="18px" className="mt-3" />
      <Card as="section" className="student-study-chapters-card mt-6">
        <Skeleton height="58px" />
        <Skeleton height="58px" className="mt-2" />
      </Card>
    </PageContainer>
  );
}
