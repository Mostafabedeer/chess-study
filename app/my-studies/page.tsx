import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { getCurrentProfile } from "@/src/lib/auth/profile";
import { signOutAction } from "@/src/lib/auth/actions";

export const instant = false;

export default async function MyStudiesPlaceholder() {
  const supabase = await createClient();
  const profile = await getCurrentProfile(supabase);
  if (!profile) redirect("/login");

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-[28px] font-semibold">My Studies</h1>
      <p className="mt-3 text-text-soft">
        {profile.full_name ?? "Student"} — {profile.role}
      </p>
      <form action={signOutAction} className="mt-6">
        <button
          type="submit"
          className="h-11 rounded-lg bg-panel-2 px-5 text-text"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}
