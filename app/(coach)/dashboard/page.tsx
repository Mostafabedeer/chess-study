import { signOutAction } from "@/src/lib/auth/actions";
import { requireCoach } from "@/src/lib/data/studies";

export const instant = false;

export default async function DashboardPlaceholder() {
  const { profile } = await requireCoach();

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-[28px] font-semibold">Dashboard</h1>
      <p className="mt-3 text-text-soft">
        {profile.full_name ?? "Coach"} — {profile.role}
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
