import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AccountChrome from "@/src/components/settings/AccountChrome";
import SiteFooter from "@/src/components/SiteFooter";
import { getCoachNewCommentCount } from "@/src/lib/data/comments";
import { createClient } from "@/supabase/server";

export const metadata: Metadata = { title: "About and licenses | ChessStudy" };

const SOURCE_REPOSITORY_URL = "https://github.com/OWNER/REPOSITORY";

export default async function AboutPage() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error)
    throw new Error(`Could not validate your session: ${error.message}`);
  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name,role,is_demo")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError)
    throw new Error(`Could not load your profile: ${profileError.message}`);
  if (!profile || (profile.role !== "coach" && profile.role !== "student")) {
    redirect("/login");
  }
  const newCommentCount =
    profile.role === "coach"
      ? await getCoachNewCommentCount(supabase, user.id)
      : 0;

  return (
    <>
      <AccountChrome
        role={profile.role}
        name={
          profile.full_name ?? (profile.role === "coach" ? "Coach" : "Student")
        }
        demoMode={
          profile.is_demo || process.env.NEXT_PUBLIC_DEMO_MODE === "true"
        }
        newCommentCount={newCommentCount}
      />
      <main className='mx-auto max-w-4xl px-4 py-8 sm:px-6'>
        <header className='mb-6'>
          <Link
            href='/settings'
            className='inline-flex min-h-11 items-center text-sm text-accent underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent'
          >
            ← Settings
          </Link>
          <h1 className='mt-3 text-[28px] font-semibold'>About and licenses</h1>
          <p className='mt-2 text-text-soft'>
            ChessStudy helps coaches organize annotated games and share lessons
            with their students.
          </p>
        </header>

        <section className='rounded-xl border border-border bg-panel p-5 sm:p-6'>
          <h2 className='text-xl font-semibold'>Credits and licenses</h2>
          <ul className='mt-4 space-y-4 text-sm leading-6 text-text-soft'>
            <li>
              <strong className='text-text'>Chessground:</strong> provided by
              Lichess, GPL-3.0-or-later.
            </li>
            <li>
              <strong className='text-text'>Merida piece set:</strong> by
              Armando Hernandez Marroquin, from Lichess, GPLv2+ (see{" "}
              <a
                href='https://github.com/lichess-org/lila/blob/master/COPYING.md'
                target='_blank'
                rel='noreferrer'
                className='text-accent underline-offset-2 hover:underline'
              >
                Lichess COPYING.md
              </a>
              ).
            </li>
            <li>
              <strong className='text-text'>Stockfish:</strong> chess engine,
              distributed under GPL-3.0.
            </li>
            <li>
              <strong className='text-text'>chess.js:</strong> chess rules and
              PGN utilities, BSD-2-Clause.
            </li>
            <li>
              <strong className='text-text'>Supabase JavaScript client:</strong>{" "}
              MIT.
            </li>
            <li>
              <strong className='text-text'>Next.js:</strong> web framework,
              MIT.
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
