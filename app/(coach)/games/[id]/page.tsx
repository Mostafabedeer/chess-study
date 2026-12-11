import Link from "next/link";
import { notFound } from "next/navigation";
import GameViewer from "@/src/components/coach/games/GameViewer";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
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
  const gameTitle = `${game.white || "Unknown"} vs ${game.black || "Unknown"}`;

  return (
    <main className="game-detail-page mx-auto max-w-[1800px] px-4 py-8 sm:px-6 lg:px-8">
      <GameViewer
        pgn={game.pgn}
        white={game.white}
        whiteElo={game.white_elo}
        black={game.black}
        blackElo={game.black_elo}
        contextPanel={
          <div className="game-detail-context flex flex-col gap-3">
            <Breadcrumbs
              items={[
                { label: "Games", href: "/games" },
                { label: gameTitle },
              ]}
            />
            <section className="ui-card flex min-h-0 flex-col gap-4 p-4">
              <div>
                <h1 className="text-xl font-semibold">{gameTitle}</h1>
                <p className="mt-1 text-sm text-text-muted">
                  {game.event || "Game"}
                </p>
              </div>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">
                <dt className="text-text-muted">Result</dt>
                <dd className="text-text-soft">{formatResult(game.result)}</dd>
                <dt className="text-text-muted">Opening</dt>
                <dd className="text-text-soft">
                  {game.opening || "Unknown"}
                  {game.eco ? ` (${game.eco})` : ""}
                </dd>
                <dt className="text-text-muted">Date</dt>
                <dd className="text-text-soft">
                  {game.date || (game.year ? String(game.year) : "Unknown")}
                </dd>
              </dl>
              <div className="flex flex-col gap-2">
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
              <p className="mt-auto text-xs text-text-muted">Source: Coach</p>
            </section>
          </div>
        }
      />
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
