import Link from "next/link";
import PgnImportDialog from "@/src/components/coach/PgnImportDialog";
import { AddToStudyButton } from "@/src/components/coach/games/GameActions";
import {
  getGameStudyDestinations,
  getGamesPageData,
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
  const [{ games, total, page, pageCount }, destinations] = await Promise.all([
    getGamesPageData(filters),
    getGameStudyDestinations(),
  ]);
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold">Games database</h1>
          <p className="mt-1 text-sm text-text-muted">
            {total.toLocaleString()} {total === 1 ? "game" : "games"}
          </p>
        </div>
        <PgnImportDialog
          studies={destinations.studies}
          defaultDestination="games"
          demoMode={demoMode}
        />
      </header>

      <form
        method="get"
        action="/games"
        className="mb-6 grid gap-3 rounded-xl border border-border bg-panel p-4 sm:grid-cols-2 lg:grid-cols-[minmax(200px,1.5fr)_minmax(140px,0.8fr)_minmax(150px,1fr)_minmax(110px,0.6fr)_auto]"
      >
        <label className="flex flex-col gap-1.5 text-xs font-medium text-text-muted">
          Search players, event or opening
          <input
            type="search"
            name="q"
            maxLength={100}
            defaultValue={filters.search}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-text-muted">
          Result
          <select name="result" defaultValue={filters.result} className={inputClass}>
            <option value="">All results</option>
            <option value="1-0">White won</option>
            <option value="0-1">Black won</option>
            <option value="1/2-1/2">Draw</option>
            <option value="*">Unfinished</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-text-muted">
          Opening or ECO
          <input
            type="search"
            name="opening"
            maxLength={100}
            defaultValue={filters.opening}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-text-muted">
          Year
          <input
            type="number"
            name="year"
            min={1000}
            max={9999}
            defaultValue={filters.year ?? ""}
            className={inputClass}
          />
        </label>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
          <button type="submit" className={primaryButton}>
            Apply filters
          </button>
          <Link href="/games" className={secondaryButton}>
            Clear
          </Link>
        </div>
      </form>

      {total === 0 && !hasFilters(filters) ? (
        <section className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-border bg-panel px-5 py-12 text-center">
          <h2 className="text-xl font-semibold">No games yet</h2>
          <p className="mt-2 max-w-md text-sm text-text-muted">
            Import a PGN file to build your games database.
          </p>
          <div className="mt-5">
            <PgnImportDialog
              studies={destinations.studies}
              defaultDestination="games"
              demoMode={demoMode}
            />
          </div>
        </section>
      ) : total === 0 ? (
        <section className="rounded-xl border border-border bg-panel px-5 py-12 text-center">
          <h2 className="text-xl font-semibold">No results for these filters</h2>
          <p className="mt-2 text-sm text-text-muted">
            Try changing your search or clearing the filters.
          </p>
          <Link href="/games" className={`${secondaryButton} mt-5`}>
            Clear filters
          </Link>
        </section>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border bg-panel">
            <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
              <thead className="bg-panel-2 text-xs uppercase tracking-wide text-text-muted">
                <tr>
                  <th scope="col" className={tableHeader}>White</th>
                  <th scope="col" className={tableHeader}>Black</th>
                  <th scope="col" className={tableHeader}>Result</th>
                  <th scope="col" className={tableHeader}>Opening</th>
                  <th scope="col" className={tableHeader}>Event</th>
                  <th scope="col" className={tableHeader}>Date</th>
                  <th scope="col" className={tableHeader}>Source</th>
                  <th scope="col" className={tableHeader}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {games.map((game) => (
                  <tr key={game.id} className="hover:bg-background/50">
                    <td className={tableCell}>
                      <Link
                        href={`/games/${game.id}`}
                        className="font-medium text-text underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        {game.white || "Unknown"}
                      </Link>
                      {game.white_elo && (
                        <span className="ml-1.5 text-xs text-text-muted">({game.white_elo})</span>
                      )}
                    </td>
                    <td className={tableCell}>
                      <Link
                        href={`/games/${game.id}`}
                        className="font-medium text-text underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        {game.black || "Unknown"}
                      </Link>
                      {game.black_elo && (
                        <span className="ml-1.5 text-xs text-text-muted">({game.black_elo})</span>
                      )}
                    </td>
                    <td className={tableCell}>{formatResult(game.result)}</td>
                    <td className={`${tableCell} max-w-56 truncate`} title={game.opening ?? game.eco ?? ""}>
                      {game.opening || game.eco || "—"}
                      {game.opening && game.eco ? (
                        <span className="ml-1 text-xs text-text-muted">{game.eco}</span>
                      ) : null}
                    </td>
                    <td className={`${tableCell} max-w-48 truncate`} title={game.event ?? ""}>{game.event || "—"}</td>
                    <td className={tableCell}>{game.date || (game.year ? String(game.year) : "—")}</td>
                    <td className={tableCell}>Coach</td>
                    <td className={tableCell}>
                      <AddToStudyButton gameId={game.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav
            aria-label="Games pages"
            className="mt-5 flex flex-wrap items-center justify-between gap-3"
          >
            <p className="text-sm text-text-muted">
              Page {page} of {pageCount}
            </p>
            <div className="flex gap-2">
              {page > 1 && (
                <Link
                  href={pageHref(page - 1, filters)}
                  className={secondaryButton}
                >
                  Previous
                </Link>
              )}
              {page < pageCount && (
                <Link href={pageHref(page + 1, filters)} className={secondaryButton}>
                  Next
                </Link>
              )}
            </div>
          </nav>
        </>
      )}
    </main>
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

const inputClass =
  "min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-accent";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 font-semibold text-accent-text outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-accent";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent";
const tableHeader = "px-4 py-3 font-semibold";
const tableCell = "px-4 py-3 text-text-soft";
