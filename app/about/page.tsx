import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountChrome from "@/src/components/settings/AccountChrome";
import SiteFooter from "@/src/components/SiteFooter";
import { getCoachNewCommentCount } from "@/src/lib/data/comments";
import { createClient } from "@/supabase/server";
import {
  Breadcrumbs,
  Card,
  PageContainer,
  PageHeader,
} from "@/src/components/ui";

export const metadata: Metadata = { title: "About and licenses | ChessStudy" };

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
        studentId={user.id}
        name={
          profile.full_name ?? (profile.role === "coach" ? "Coach" : "Student")
        }
        demoMode={
          profile.is_demo || process.env.NEXT_PUBLIC_DEMO_MODE === "true"
        }
        newCommentCount={newCommentCount}
      />
      <PageContainer width="780" className="about-page">
        <Breadcrumbs
          items={[
            { label: "Settings", href: "/settings" },
            { label: "About and licenses" },
          ]}
        />
        <PageHeader
          title="About and licenses"
          subtitle="ChessStudy helps coaches organize annotated games and share lessons with their students."
        />

        <Card as="section" className="about-credits">
          <h2 className='text-xl font-semibold'>Credits and licenses</h2>
          <ul className='about-credits__list'>
            <li>
              <strong className='text-text'>react-chessboard:</strong> by Ryan
              Gregory, MIT (see the{" "}
              <a
                href='https://github.com/Clariity/react-chessboard'
                target='_blank'
                rel='noreferrer'
                className='text-accent underline-offset-2 hover:underline'
              >
                source repository
              </a>
              ).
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
        </Card>
      </PageContainer>
      <SiteFooter />
    </>
  );
}
