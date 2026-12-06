import { createAdminClient } from "@/src/lib/supabase/admin";
import { AcceptInviteForm } from "@/src/lib/auth/auth-forms";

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
    <main className="flex min-h-[calc(100vh-36px)] items-center px-6 py-12 sm:justify-center">
      <section className="w-full max-w-[640px]">
        <h1 className="text-[28px] font-semibold sm:text-[32px]">
          Join your coach on ChessStudy
        </h1>
        <p className="mt-3 mb-6 text-[15px] text-text-soft">
          You were invited to view studies. Set a password to continue.
        </p>
        {message ? (
          <div
            role="alert"
            className="rounded-lg border border-error-border bg-error-bg px-5 py-4"
          >
            {message}
          </div>
        ) : invite ? (
          <AcceptInviteForm token={token} email={invite.email} />
        ) : null}
      </section>
    </main>
  );
}
