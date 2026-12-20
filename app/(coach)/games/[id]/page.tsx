import Link from "next/link";
import { notFound } from "next/navigation";
import GameViewer from "@/src/components/coach/games/GameViewer";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import {
  AddGameToStudyDialog,
  DeleteGameButton,
} from "@/src/components/coach/games/GameActions";
import TeachGameLiveDialog from "@/src/components/coach/games/TeachGameLiveDialog";
import {
  getGameDetailData,
  getGameStudyDestinations,
  getTeachLiveOptionsData,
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
  const [game, destinations, teachLiveOptions] = await Promise.all([
    getGameDetailData(id),
    getGameStudyDestinations(),
    getTeachLiveOptionsData(),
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
          <div className="game-detail-context">
            <Breadcrumbs
              items={[
                { label: "Games", href: "/games" },
                { label: gameTitle },
              ]}
            />
            <section className="game-detail-summary">
              <h1 className="game-detail-title">{gameTitle}</h1>
              <p className="game-detail-meta">
                {[
                  `${game.opening || "Unknown"}${game.eco ? ` (${game.eco})` : ""}`,
                  formatResult(game.result),
                  game.event || "Game",
                  game.date || (game.year ? String(game.year) : "Unknown"),
                ].join(" · ")}
              </p>
              <div className="game-detail-actions">
                <TeachGameLiveDialog
                  game={game}
                  students={teachLiveOptions.students}
                  activeSession={teachLiveOptions.activeSession}
                />
                <AddGameToStudyDialog
                  gameId={game.id}
                  studies={destinations.studies}
                  categories={destinations.categories}
                  initialOpen={firstParam(search.action) === "add-to-study"}
                />
                <Link
                  href={`/session/game/${game.id}`}
                  className={actionButton}
                >
                  Analyze privately
                </Link>
                <a
                  href={`/games/${game.id}/pgn`}
                  className={actionButton}
                >
                  Download PGN
                </a>
                {!demoMode && <DeleteGameButton gameId={game.id} />}
              </div>
              <p className="game-detail-source">Source: Coach</p>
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

const actionButton = "game-detail-action-link";

