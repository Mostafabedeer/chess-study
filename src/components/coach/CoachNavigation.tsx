"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { label: "Studies", href: "/studies" },
  { label: "Games", href: "/games" },
  { label: "Students", href: "/students" },
];

export default function CoachNavigation({ name }: { name: string }) {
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
              className={`flex h-full items-center border-b-2 px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                active
                  ? "border-accent text-text"
                  : "border-transparent text-text-muted hover:text-text"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <span className="ml-auto truncate pl-3 text-sm text-text-muted">
        {name}
      </span>
    </header>
  );
}
