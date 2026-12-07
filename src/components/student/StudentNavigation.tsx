"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import SignOutForm from "@/src/components/auth/SignOutForm";
import MobileNavigationMenu from "@/src/components/navigation/MobileNavigationMenu";

export default function StudentNavigation({
  name,
  demoMode,
}: {
  name: string;
  demoMode: boolean;
}) {
  const pathname = usePathname();
  const studiesActive =
    pathname === "/my-studies" || pathname.startsWith("/my-studies/");
  const settingsActive = pathname === "/settings";

  return (
    <header className="relative z-50 flex h-14 items-center border-b border-border bg-background px-4 sm:px-6">
      <Link
        href="/my-studies"
        className="mr-6 shrink-0 text-lg font-bold text-text outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        ChessStudy
      </Link>
      <div className="ml-auto hidden h-full items-center lg:flex">
        <Link
          href="/my-studies"
          aria-current={studiesActive ? "page" : undefined}
          className={`flex h-full items-center border-b-2 px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            studiesActive
              ? "border-accent text-text"
              : "border-transparent text-text-muted hover:text-text"
          }`}
        >
          My studies
        </Link>
        <span className="truncate pl-3 text-sm text-text-muted">
          <span className="hidden sm:inline">{name} · </span>
          Student
        </span>
        <Link
          href="/settings"
          aria-current={settingsActive ? "page" : undefined}
          className={`ml-2 inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-sm outline-none hover:bg-panel-2 focus-visible:ring-2 focus-visible:ring-accent sm:ml-3 sm:px-3 ${
            settingsActive ? "text-text" : "text-text-soft"
          }`}
        >
          Settings
        </Link>
        {!demoMode && <SignOutForm className="ml-1 sm:ml-2" />}
      </div>
      <MobileNavigationMenu
        role="student"
        name={name}
        links={[
          { label: "My studies", href: "/my-studies" },
          { label: "Settings", href: "/settings" },
        ]}
      >
        {!demoMode && <SignOutForm className="w-full" />}
      </MobileNavigationMenu>
    </header>
  );
}
