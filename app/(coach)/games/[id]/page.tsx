import Link from "next/link";
import { notFound } from "next/navigation";
import GameViewer from "@/src/components/coach/games/GameViewer";
import {
  AddGameToStudyDialog,
  DeleteGameButton,
} from "@/src/components/coach/games/GameActions";
import {
  getGameDetailData,
  getGameStudyDestinations,
} from "@/src/lib/data/games";
import { isUuid } from "@/src/lib/data/studies";

export const instant = false;

export default async function GameDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ action?: string | string[] }>;
}) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const [game, destinations] = await Promise.all([
    getGameDetailData(id),
    getGameStudyDestinations(),
  ]);
  if (!game) notFound();
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-5">
        <Link
          href="/games"
          className="text-sm text-text-muted underline-offset-2 hover:text-text hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          ← Games database
        </Link>
      </div>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">
            {game.white || "Unknown"} vs {game.black || "Unknown"}
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            {game.event || "Game"}{game.date ? ` · ${game.date}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AddGameToStudyDialog
            gameId={game.id}
            studies={destinations.studies}
            categories={destinations.categories}
            initialOpen={firstParam(search.action) === "add-to-study"}
          />
          <Link href={`/session/game/${game.id}`} className={actionButton}>
            Open in session
          </Link>
          <a href={`/games/${game.id}/pgn`} className={actionButton}>
            Download PGN
          </a>
          {!demoMode && <DeleteGameButton gameId={game.id} />}
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <GameViewer
          pgn={game.pgn}
          white={game.white}
          whiteElo={game.white_elo}
          black={game.black}
          blackElo={game.black_elo}
        />
        <aside className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-panel p-5">
            <h2 className="text-sm font-semibold">Game details</h2>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">
              <dt className="text-text-muted">Result</dt>
              <dd className="text-text-soft">{formatResult(game.result)}</dd>
              <dt className="text-text-muted">Opening</dt>
              <dd className="text-text-soft">
                {game.opening || "Unknown"}
                {game.eco ? ` (${game.eco})` : ""}
              </dd>
              <dt className="text-text-muted">Event</dt>
              <dd className="break-words text-text-soft">{game.event || "—"}</dd>
              <dt className="text-text-muted">Date</dt>
              <dd className="text-text-soft">
                {game.date || (game.year ? String(game.year) : "Unknown")}
              </dd>
            </dl>
          </section>
          <p className="text-xs text-text-muted">Source: Coach</p>
        </aside>
      </div>
    </main>
  );
}

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function formatResult(result: string | null): string {
  if (result === "1-0") return "White won";
  if (result === "0-1") return "Black won";
  if (result === "1/2-1/2") return "Draw";
  if (result === "*") return "Unfinished";
  return result || "Unknown";
}

const actionButton =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent";
