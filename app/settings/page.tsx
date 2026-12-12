import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountChrome from "@/src/components/settings/AccountChrome";
import SiteFooter from "@/src/components/SiteFooter";
import SettingsForms from "@/src/components/settings/SettingsForms";
import { ButtonLink, PageContainer, PageHeader } from "@/src/components/ui";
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
        studentId={user.id}
        name={
          profile.full_name ?? (profile.role === "coach" ? "Coach" : "Student")
        }
        demoMode={demoMode}
        newCommentCount={newCommentCount}
      />
      <PageContainer width="1040" className="settings-page">
        <PageHeader
          title="Settings"
          subtitle="Your profile and password."
          actions={
            <ButtonLink href="/about" variant="ghost">
              About and licenses
            </ButtonLink>
          }
        />
        <SettingsForms
          role={profile.role}
          fullName={profile.full_name ?? ""}
          fideId={profile.role === "coach" ? profile.fide_id : null}
          email={user.email ?? ""}
          isDemo={demoMode}
        />
      </PageContainer>
      <SiteFooter />
    </>
  );
}
