import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AccountChrome from "@/src/components/settings/AccountChrome";
import SiteFooter from "@/src/components/SiteFooter";
import SettingsForms from "@/src/components/settings/SettingsForms";
import { createClient } from "@/supabase/server";
import { getCoachNewCommentCount } from "@/src/lib/data/comments";

export const metadata: Metadata = { title: "Settings | ChessStudy" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError)
    throw new Error(`Could not validate your session: ${authError.message}`);
  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name,fide_id,role,is_demo")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError)
    throw new Error(`Could not load your profile: ${profileError.message}`);
  if (!profile || (profile.role !== "coach" && profile.role !== "student")) {
    redirect("/login");
  }
  const demoMode =
    profile.is_demo || process.env.NEXT_PUBLIC_DEMO_MODE === "true";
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
        demoMode={demoMode}
        newCommentCount={newCommentCount}
      />
      <main className='mx-auto max-w-5xl px-4 py-8 sm:px-6'>
        <header className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <p className='text-xs font-semibold uppercase tracking-wider text-text-muted'>
              Account
            </p>
            <h1 className='mt-1 text-[28px] font-semibold'>Settings</h1>
          </div>
          <Link
            href='/about'
            className='inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-accent underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent'
          >
            About and licenses
          </Link>
        </header>
        <SettingsForms
          role={profile.role}
          fullName={profile.full_name ?? ""}
          fideId={profile.role === "coach" ? profile.fide_id : null}
          email={user.email ?? ""}
          isDemo={demoMode}
        />
      </main>
      <SiteFooter />
    </>
  );
}
