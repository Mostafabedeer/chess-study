import { notFound, redirect } from "next/navigation";
import PgnViewer from "@/src/components/board/PgnViewer";
import { getCurrentProfile } from "@/src/lib/auth/profile";
import { createClient } from "@/supabase/server";

export const instant = false;

const openingPgn = `1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6
6. Be3 (6. Bg5 e6 7. f4) 6... e5 7. Nb3 Be6 *
`;

const fenPgn = `[SetUp "1"]
[FEN "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1"]

1. Rd8# 1-0`;

export default async function BoardDevPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const supabase = await createClient();
  const profile = await getCurrentProfile(supabase);
  if (!profile) redirect("/login");
  if (profile.role !== "coach") redirect("/my-studies");

  return (
    <main className='dev-board-page'>
      <header>
        <h1 className='text-[28px] font-semibold'>Board and PGN viewer</h1>
        <p className='mt-2 text-sm text-text-muted'>
          Development preview. Use left and right to navigate moves, up to return to
          the start, and down to jump to the last move.
        </p>
      </header>
      <div className='dev-board-workspace'>
        <section className='dev-board-primary flex min-h-0 flex-col gap-4'>
          <h2 className='text-xl font-semibold'>Sicilian Najdorf</h2>
          <PgnViewer pgn={openingPgn} />
        </section>
        <aside className='dev-board-examples flex min-h-0 flex-col gap-6'>
          <section className='flex flex-col gap-4'>
            <h2 className='text-xl font-semibold'>FEN starting position</h2>
            <PgnViewer pgn={fenPgn} />
          </section>
          <section className='flex flex-col gap-4'>
            <h2 className='text-xl font-semibold'>Invalid PGN</h2>
            <PgnViewer pgn='1. ThisIsNotAMove' />
          </section>
        </aside>
      </div>
    </main>
  );
}
