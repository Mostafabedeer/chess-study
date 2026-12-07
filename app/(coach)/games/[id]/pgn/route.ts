import { isUuid, requireCoach } from "@/src/lib/data/studies";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) return new Response("Game not found.", { status: 404 });

  const { supabase, user } = await requireCoach();
  const { data: game, error } = await supabase
    .from("games")
    .select("pgn")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error) {
    throw new Error(`Could not download game PGN: ${error.message}`);
  }
  if (!game) return new Response("Game not found.", { status: 404 });

  return new Response(game.pgn, {
    headers: {
      "Content-Type": "application/x-chess-pgn; charset=utf-8",
      "Content-Disposition": `attachment; filename="game-${id}.pgn"`,
      "Cache-Control": "private, no-store",
    },
  });
}
