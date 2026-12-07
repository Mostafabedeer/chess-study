import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import GameViewer from "@/src/components/coach/games/GameViewer";
import { getGameDetailData } from "@/src/lib/data/games";
import { isUuid } from "@/src/lib/data/studies";

export const instant = false;

export default function GameSessionPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  return (
    <Suspense fallback={<SessionFallback />}>
      <GameSessionContent params={params} />
    </Suspense>
  );
}

async function GameSessionContent({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  await connection();
  const { gameId } = await params;
  if (!isUuid(gameId)) notFound();
  const game = await getGameDetailData(gameId);
  if (!game) notFound();

  return (
    <main className="min-h-screen">
      <header className="flex min-h-[72px] items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">Session</h1>
          <p className="truncate text-sm text-text-muted">
            {game.white || "Unknown"} vs {game.black || "Unknown"}
          </p>
        </div>
        <Link
          href={`/games/${game.id}`}
          className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-panel-2 px-4 text-text outline-none hover:bg-border focus-visible:ring-2 focus-visible:ring-accent"
        >
          Exit session
        </Link>
      </header>
      <div className="mx-auto max-w-[1360px] p-4 sm:p-6">
        <GameViewer
          pgn={game.pgn}
          white={game.white}
          whiteElo={game.white_elo}
          black={game.black}
          blackElo={game.black_elo}
        />
      </div>
    </main>
  );
}

function SessionFallback() {
  return (
    <main className="min-h-screen" aria-busy="true">
      <header className="flex min-h-[72px] items-center justify-between border-b border-border px-6 py-3">
        <div className="h-6 w-40 animate-pulse rounded bg-panel-2" />
        <div className="h-11 w-28 animate-pulse rounded-lg bg-panel-2" />
      </header>
      <div className="mx-auto max-w-[1360px] p-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,640px)_minmax(300px,420px)]">
          <div className="aspect-square w-full max-w-[640px] animate-pulse rounded-xl bg-panel-2" />
          <div className="h-64 rounded-xl bg-panel-2" />
        </div>
      </div>
    </main>
  );
}
