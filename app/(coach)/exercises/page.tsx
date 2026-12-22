import Link from "next/link";
import { Chess } from "chess.js";
import ChessBoard from "@/src/components/board/ChessBoard";
import ExerciseDeleteButton from "@/src/components/coach/exercises/ExerciseDeleteButton";
import {
  ButtonLink,
  Card,
  EmptyState,
  Field,
  PageContainer,
  PageHeader,
  Pill,
} from "@/src/components/ui";
import type { ExerciseLibraryItem } from "@/src/lib/data/exercises";
import { getExerciseLibraryData } from "@/src/lib/data/exercises";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function ExercisesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = await searchParams;
  const query = firstParam(search.q).trim().slice(0, 100);
  const selectedTag = firstParam(search.tag).trim().slice(0, 32) || "all";
  const { exercises, tags, isDemo } = await getExerciseLibraryData(query, selectedTag);

  return (
    <PageContainer className="exercise-library-page">
      <PageHeader
        title="Exercises"
        subtitle="Positions with a solution. Reuse them in any homework."
        actions={
          <div className="exercise-library-actions">
            <ButtonLink href="/exercises/new" size="46">New exercise</ButtonLink>
            <ButtonLink href="/studies" variant="secondary" size="46" title="Choose a study position in the editor">
              From a study
            </ButtonLink>
          </div>
        }
      />

      <div className="exercise-library-filters">
        <form action="/exercises" method="get" role="search" className="exercise-search">
          <Field
            className="exercise-search__field"
            label="Search exercises"
            inputProps={{
              type: "search",
              name: "q",
              placeholder: "Search title, question or tag",
              maxLength: 100,
              defaultValue: query,
            }}
          />
          {selectedTag !== "all" && <input type="hidden" name="tag" value={selectedTag} />}
          <button type="submit" className="sr-only" aria-label="Search exercises">
            Search
          </button>
        </form>
        <nav className="exercise-tag-filters" aria-label="Filter exercises by tag">
          <TagFilter href={tagHref("all", query)} active={selectedTag === "all"}>All</TagFilter>
          {tags.map((tag) => (
            <TagFilter key={tag} href={tagHref(tag, query)} active={selectedTag === tag}>
              {tag}
            </TagFilter>
          ))}
        </nav>
      </div>

      {exercises.length ? (
        <div className="exercise-grid">
          {exercises.map((exercise) => (
            <ExerciseCard key={exercise.id} exercise={exercise} isDemo={isDemo} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={query || selectedTag !== "all" ? "No matching exercises" : "No exercises yet"}
          description={
            query || selectedTag !== "all"
              ? "Try a different search or clear the tag filter."
              : "Create a reusable position and record its correct lines."
          }
          action={
            <ButtonLink href={query || selectedTag !== "all" ? "/exercises" : "/exercises/new"}>
              {query || selectedTag !== "all" ? "Clear filters" : "New exercise"}
            </ButtonLink>
          }
        />
      )}
    </PageContainer>
  );
}

function ExerciseCard({
  exercise,
  isDemo,
}: {
  exercise: ExerciseLibraryItem;
  isDemo: boolean;
}) {
  return (
    <Card as="article" className="exercise-card">
      <Link
        href={`/exercises/${exercise.id}/edit`}
        className="exercise-card__main"
        aria-label={`Edit ${exercise.title}`}
      >
        <div className="exercise-card__board">
          <ChessBoard
            fen={exercise.previewFen}
            orientation={new Chess(exercise.previewFen).turn() === "b" ? "black" : "white"}
            symbolsHostId={`exercise-library-board-${exercise.id}`}
            viewOnly
            showCoordinates
          />
        </div>
        <h2 className="exercise-card__title">{exercise.title}</h2>
      </Link>
      {exercise.tags.length > 0 && (
        <div className="exercise-card__tags" aria-label="Tags">
          {exercise.tags.slice(0, 4).map((tag) => <Pill key={tag}>{tag}</Pill>)}
        </div>
      )}
      <div className="exercise-card__meta">
        <span>Used in {exercise.homeworkCount} homework</span>
        <span className="exercise-difficulty" aria-label={`Difficulty ${exercise.difficulty} of 5`}>
          {Array.from({ length: 5 }, (_, index) => (
            <span key={index} aria-hidden="true" className={index < exercise.difficulty ? "is-filled" : ""} />
          ))}
        </span>
      </div>
      <div className="exercise-card__actions">
        <Link href={`/exercises/${exercise.id}/edit`} className="exercise-card__edit-link">
          Edit exercise
        </Link>
        {!isDemo && <ExerciseDeleteButton id={exercise.id} />}
      </div>
    </Card>
  );
}

function TagFilter({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: string;
}) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className="exercise-tag-filter">
      {children}
    </Link>
  );
}

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function tagHref(tag: string, query: string): string {
  const params = new URLSearchParams();
  if (tag !== "all") params.set("tag", tag);
  if (query) params.set("q", query);
  const queryString = params.toString();
  return queryString ? `/exercises?${queryString}` : "/exercises";
}