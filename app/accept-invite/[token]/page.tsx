import { AcceptInviteForm } from "@/src/lib/auth/auth-forms";
import { createAdminClient } from "@/supabase/admin";
import AuthShell from "@/src/components/auth/AuthShell";

export const instant = false;

export default async function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const admin = createAdminClient();
  const { data: invite, error } = await admin
    .from("invites")
    .select("email,accepted_at,expires_at")
    .eq("token", token)
    .maybeSingle();

  let message: string | null = null;
  if (error || !invite) {
    message = "This invitation link is invalid.";
  } else if (invite.accepted_at) {
    message = "This invitation has already been used.";
  } else if (invite.expires_at <= new Date().toISOString()) {
    message = "This invitation link has expired.";
  }

  return (
    <AuthShell
      title="Join your coach on ChessStudy"
      subtitle="You were invited to join a coach. Create an account or sign in with your existing student account."
    >
      {message ? (
        <div role="alert" className="auth-form__error">
          {message}
        </div>
      ) : invite ? (
        <AcceptInviteForm token={token} email={invite.email} />
      ) : null}
    </AuthShell>
  );
}
