"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { label: "Studies", href: "/studies" },
  { label: "Games", href: "/games" },
  { label: "Students", href: "/students" },
  { label: "Comments", href: "/comments" },
];

export default function CoachNavigation({
  name,
  newCommentCount,
}: {
  name: string;
  newCommentCount: number;
}) {
  const pathname = usePathname();

  return (
    <header className="flex h-14 items-center border-b border-border bg-background px-4 sm:px-6">
      <Link
        href="/dashboard"
        className="mr-6 shrink-0 text-lg font-bold text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        ChessStudy
      </Link>
      <nav aria-label="Coach navigation" className="flex h-full items-center gap-1">
        {links.map((link) => {
          const active =
            pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              aria-label={
                link.href === "/comments" && newCommentCount > 0
                  ? `Comments, ${newCommentCount} new`
                  : undefined
              }
              className={`flex h-full items-center border-b-2 px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                active
                  ? "border-accent text-text"
                  : "border-transparent text-text-muted hover:text-text"
              }`}
            >
              {link.label}
              {link.href === "/comments" && newCommentCount > 0 && (
                <span
                  aria-hidden="true"
                  className="ml-1.5 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-accent-text"
                >
                  {newCommentCount > 99 ? "99+" : newCommentCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <Link
        href="/settings"
        aria-label={`Account settings for ${name}`}
        className="ml-auto inline-flex min-h-11 max-w-48 items-center truncate rounded-lg pl-3 text-sm text-text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-accent"
      >
        {name}
      </Link>
    </header>
  );
}
