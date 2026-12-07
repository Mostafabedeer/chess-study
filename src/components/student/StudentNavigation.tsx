import Link from "next/link";
import { signOutAction } from "@/src/lib/auth/actions";

export default function StudentNavigation({
  name,
  demoMode,
}: {
  name: string;
  demoMode: boolean;
}) {
  return (
    <header className="flex h-14 items-center border-b border-border bg-background px-4 sm:px-6">
      <Link
        href="/my-studies"
        className="mr-6 shrink-0 text-lg font-bold text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        ChessStudy
      </Link>
      <Link
        href="/my-studies"
        aria-current="page"
        className="flex h-full items-center border-b-2 border-accent px-3 text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        My studies
      </Link>
      <span className="ml-auto truncate pl-3 text-sm text-text-muted">
        <span className="hidden sm:inline">{name} · </span>
        Student
      </span>
      {!demoMode && (
        <form action={signOutAction} className="ml-3">
          <button
            type="submit"
            className="min-h-11 rounded-lg px-3 text-sm text-text-soft outline-none hover:bg-panel-2 focus-visible:ring-2 focus-visible:ring-accent"
          >
            Sign out
          </button>
        </form>
      )}
    </header>
  );
}
