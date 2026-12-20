import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import GameSessionMode from "@/src/components/coach/games/GameSessionMode";
import {
  getGameDetailData,
  getTeachLiveOptionsData,
} from "@/src/lib/data/games";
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
  const [game, teachLiveOptions] = await Promise.all([
    getGameDetailData(gameId),
    getTeachLiveOptionsData(),
  ]);
  if (!game) notFound();

  return (
    <GameSessionMode
      gameId={game.id}
      pgn={game.pgn}
      white={game.white}
      whiteElo={game.white_elo}
      black={game.black}
      blackElo={game.black_elo}
      event={game.event}
      opening={game.opening}
      eco={game.eco}
      date={game.date}
      result={game.result}
      students={teachLiveOptions.students}
      activeSession={teachLiveOptions.activeSession}
    />
  );
}

function SessionFallback() {
  return (
    <main className="min-h-screen" aria-busy="true">
      <header className="flex min-h-[72px] items-center justify-between border-b border-border px-6 py-3">
        <div className="h-6 w-40 animate-pulse rounded bg-panel-2" />
        <div className="h-11 w-28 animate-pulse rounded-lg bg-panel-2" />
      </header>
      <div className="mx-auto max-w-[1800px] p-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(220px,0.8fr)_minmax(0,1.45fr)_minmax(300px,0.95fr)]">
          <div className="h-64 animate-pulse rounded-xl bg-panel-2" />
          <div className="aspect-square w-full max-w-[720px] animate-pulse rounded-xl bg-panel-2" />
          <div className="h-64 rounded-xl bg-panel-2" />
        </div>
      </div>
    </main>
  );
}
