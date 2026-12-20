import Link from "next/link";
import PgnImportDialog from "@/src/components/coach/PgnImportDialog";
import { AddToStudyButton } from "@/src/components/coach/games/GameActions";
import TeachGameLiveDialog from "@/src/components/coach/games/TeachGameLiveDialog";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Field,
  PageContainer,
  PageHeader,
} from "@/src/components/ui";
import {
  getGameStudyDestinations,
  getGamesPageData,
  getTeachLiveOptionsData,
} from "@/src/lib/data/games";

export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;

export default async function GamesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = await searchParams;
  const filters = {
    search: firstParam(search.q).trim().slice(0, 100),
    result: validResult(firstParam(search.result)),
    opening: firstParam(search.opening).trim().slice(0, 100),
    year: validYear(firstParam(search.year)),
    page: validPage(firstParam(search.page)),
  };
  const [
    { games, total, page, pageCount },
    destinations,
    teachLiveOptions,
  ] = await Promise.all([
    getGamesPageData(filters),
    getGameStudyDestinations(),
    getTeachLiveOptionsData(),
  ]);
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const importDialog = (
    <PgnImportDialog
      studies={destinations.studies}
      defaultDestination="games"
      demoMode={demoMode}
    />
  );
  const filtersForm = (
    <form method="get" action="/games" className="coach-games-filter">
      <Field
        className="coach-games-filter__field"
        label="Search players, event or opening"
        inputProps={{
          type: "search",
          name: "q",
          maxLength: 100,
          defaultValue: filters.search,
          placeholder: "Search player, opening or event",
        }}
      />
      <Field
        className="coach-games-filter__field"
        label="Result"
        as="select"
        selectProps={{ name: "result", defaultValue: filters.result }}
      >
        <option value="">Result: any</option>
        <option value="1-0">White won</option>
        <option value="0-1">Black won</option>
        <option value="1/2-1/2">Draw</option>
        <option value="*">Unfinished</option>
      </Field>
      <Field
        className="coach-games-filter__field"
        label="Opening or ECO"
        inputProps={{
          type: "search",
          name: "opening",
          maxLength: 100,
          defaultValue: filters.opening,
          placeholder: "Opening: any",
        }}
      />
      <Field
        className="coach-games-filter__field"
        label="Year"
        inputProps={{
          type: "number",
          name: "year",
          min: 1000,
          max: 9999,
          defaultValue: filters.year ?? "",
          placeholder: "Year",
        }}
      />
      <div className="coach-games-filter__actions">
        <Button type="submit" variant="primary" size="46">
          Apply filters
        </Button>
        <ButtonLink href="/games" variant="ghost" size="46">
          Clear
        </ButtonLink>
      </div>
    </form>
  );

  return (
    <PageContainer width="1100" className="coach-games-page">
      {total > 0 && (
        <PageHeader
          title="Games database"
          subtitle={`${total.toLocaleString()} ${total === 1 ? "game" : "games"}`}
          actions={importDialog}
        />
      )}

      {total === 0 ? (
        <Card className="coach-games-empty-card">
          <EmptyState
            title={
              !hasFilters(filters)
                ? "No games yet"
                : "No results for these filters"
            }
            description={
              !hasFilters(filters)
                ? "Import a PGN file to build your database."
                : "Try changing your search or clearing the filters."
            }
            action={
              !hasFilters(filters) ? (
                importDialog
              ) : (
                <ButtonLink href="/games" variant="secondary" size="46">
                  Clear filters
                </ButtonLink>
              )
            }
          />
        </Card>
      ) : (
        <>
          <Card className="coach-games-table-card">
            {filtersForm}
            <div className="coach-games-table-scroll">
              <table className="coach-games-table">
                <thead>
                  <tr>
                    <th scope="col">White</th>
                    <th scope="col">Black</th>
                    <th scope="col">Result</th>
                    <th scope="col">Opening</th>
                    <th scope="col">Event</th>
                    <th scope="col">Date</th>
                    <th scope="col">Source</th>
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {games.map((game) => (
                    <tr key={game.id}>
                      <td>
                        <Link href={`/games/${game.id}`}>
                          {game.white || "Unknown"}
                          {game.white_elo && (
                            <span className="coach-game-player-elo">
                              {` (${game.white_elo})`}
                            </span>
                          )}
                        </Link>
                      </td>
                      <td>
                        <Link href={`/games/${game.id}`}>
                          {game.black || "Unknown"}
                          {game.black_elo && (
                            <span className="coach-game-player-elo">
                              {` (${game.black_elo})`}
                            </span>
                          )}
                        </Link>
                      </td>
                      <td>
                        <Link href={`/games/${game.id}`}>
                          <span className="coach-game-result">
                            {formatResult(game.result)}
                          </span>
                        </Link>
                      </td>
                      <td title={game.opening ?? game.eco ?? ""}>
                        <Link href={`/games/${game.id}`}>
                          {game.opening || game.eco || "—"}
                          {game.opening && game.eco && <span> {game.eco}</span>}
                        </Link>
                      </td>
                      <td title={game.event ?? ""}>
                        <Link href={`/games/${game.id}`}>{game.event || "—"}</Link>
                      </td>
                      <td>
                        <Link href={`/games/${game.id}`}>
                          {game.date || (game.year ? String(game.year) : "—")}
                        </Link>
                      </td>
                      <td>
                        <Link href={`/games/${game.id}`}>Coach</Link>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-2">
                          <TeachGameLiveDialog
                            game={game}
                            students={teachLiveOptions.students}
                            activeSession={teachLiveOptions.activeSession}
                          />
                          <AddToStudyButton gameId={game.id} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="coach-games-mobile-list">
            {games.map((game) => (
              <Card as="article" className="coach-game-mobile-card" key={game.id}>
                <Link
                  href={`/games/${game.id}`}
                  aria-label={`View game: ${game.white || "Unknown"} vs ${game.black || "Unknown"}`}
                  className="coach-game-mobile-card__view-link"
                >
                  View game
                </Link>
                <div className="coach-game-mobile-card__players">
                  <div>
                    <span>White</span>
                    <span className="coach-game-mobile-card__player-name">
                      {game.white || "Unknown"}
                      {game.white_elo && <small> ({game.white_elo})</small>}
                    </span>
                  </div>
                  <div>
                    <span>Black</span>
                    <span className="coach-game-mobile-card__player-name">
                      {game.black || "Unknown"}
                      {game.black_elo && <small> ({game.black_elo})</small>}
                    </span>
                  </div>
                  <strong className="coach-game-mobile-card__result coach-game-result">
                    {formatResult(game.result)}
                  </strong>
                </div>
                <p className="coach-game-mobile-card__opening">
                  {game.opening || game.eco || "Opening not listed"}
                  {game.opening && game.eco && <span> · {game.eco}</span>}
                </p>
                <dl className="coach-game-mobile-card__meta">
                  <div><dt>Event</dt><dd>{game.event || "—"}</dd></div>
                  <div><dt>Date</dt><dd>{game.date || (game.year ? String(game.year) : "—")}</dd></div>
                  <div><dt>Source</dt><dd>Coach</dd></div>
                </dl>
                <div className="coach-game-mobile-card__actions flex flex-wrap gap-2">
                  <TeachGameLiveDialog
                    game={game}
                    students={teachLiveOptions.students}
                    activeSession={teachLiveOptions.activeSession}
                  />
                  <AddToStudyButton gameId={game.id} />
                </div>
              </Card>
            ))}
          </div>

          <nav aria-label="Games pages" className="coach-games-pagination">
            <p>Page {page} of {pageCount}</p>
            <div>
              {page > 1 && (
                <ButtonLink href={pageHref(page - 1, filters)} variant="secondary" size="44">
                  Previous
                </ButtonLink>
              )}
              {page < pageCount && (
                <ButtonLink href={pageHref(page + 1, filters)} variant="secondary" size="44">
                  Next
                </ButtonLink>
              )}
            </div>
          </nav>
        </>
      )}
    </PageContainer>
  );
}

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function validResult(value: string): string {
  return ["1-0", "0-1", "1/2-1/2", "*"].includes(value) ? value : "";
}

function validYear(value: string): number | null {
  if (!/^\d{4}$/.test(value)) return null;
  const year = Number(value);
  return year >= 1000 && year <= 9999 ? year : null;
}

function validPage(value: string): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100000) : 1;
}

function hasFilters(filters: {
  search: string;
  result: string;
  opening: string;
  year: number | null;
}): boolean {
  return Boolean(filters.search || filters.result || filters.opening || filters.year);
}

function pageHref(
  page: number,
  filters: { search: string; result: string; opening: string; year: number | null },
): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("q", filters.search);
  if (filters.result) params.set("result", filters.result);
  if (filters.opening) params.set("opening", filters.opening);
  if (filters.year !== null) params.set("year", String(filters.year));
  params.set("page", String(page));
  return `/games?${params.toString()}`;
}

function formatResult(result: string | null): string {
  if (result === "1-0") return "White won";
  if (result === "0-1") return "Black won";
  if (result === "1/2-1/2") return "Draw";
  if (result === "*") return "Unfinished";
  return result || "—";
}


