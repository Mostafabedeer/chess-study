import Link from "next/link";

interface Chapter {
  id: string;
  title: string;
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
    <main className='mx-auto max-w-3xl px-4 py-8 sm:px-6'>
      <Link
        href={backHref}
        className='inline-flex min-h-11 items-center text-sm text-text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-accent'
      >
        &lt; {backLabel}
      </Link>
      <header className='mt-4'>
        <p className='text-sm text-text-muted'>Study</p>
        <h1 className='mt-1 text-[28px] font-semibold'>{studyTitle}</h1>
        <p className='mt-2 text-sm text-text-muted'>
          Choose a chapter to open.
        </p>
      </header>

      {chapters.length > 0 ? (
        <nav
          aria-label={`Chapters in ${studyTitle}`}
          className='mt-6 grid gap-3 grid-cols-1'
        >
          {chapters.map((chapter, index) => (
            <Link
              key={chapter.id}
              href={chapterHref(chapter.id)}
              className='group flex min-h-16 items-center gap-1 sm:gap-3 rounded-xl border border-border bg-panel p-2 sm:p-4 outline-none transition-colors hover:border-accent/60 focus-visible:ring-2 focus-visible:ring-accent'
            >
              <span className='flex h-5 w-5 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-panel-2 text-xs sm:text-sm text-text-muted'>
                {index + 1}
              </span>
              <span className='min-w-0 text-xs sm:text-lg md:text-xl flex-1 truncate font-medium text-text group-hover:text-accent'>
                {chapter.title}
              </span>
              <span aria-hidden='true' className='text-text-muted'>
                &gt;
              </span>
            </Link>
          ))}
        </nav>
      ) : (
        <div className='mt-6 rounded-xl border border-border bg-panel px-5 py-8 text-center'>
          <p className='text-text-muted'>{emptyMessage}</p>
          {emptyAction && (
            <Link
              href={emptyAction.href}
              className='mt-4 inline-flex min-h-11 items-center rounded-lg bg-accent px-5 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent'
            >
              {emptyAction.label}
            </Link>
          )}
        </div>
      )}
    </main>
  );
}

export function StudyChapterPickerFallback() {
  return (
    <main className='mx-auto max-w-3xl px-4 py-8 sm:px-6' aria-busy='true'>
      <div className='h-4 w-28 rounded bg-panel-2' />
      <div className='mt-6 h-8 w-64 rounded bg-panel-2' />
      <div className='mt-3 h-4 w-48 rounded bg-panel-2' />
      <div className='mt-6 grid gap-3 sm:grid-cols-2'>
        <div className='h-16 rounded-xl border border-border bg-panel' />
        <div className='h-16 rounded-xl border border-border bg-panel' />
      </div>
    </main>
  );
}
