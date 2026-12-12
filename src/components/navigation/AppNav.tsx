"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import SignOutForm from "@/src/components/auth/SignOutForm";
import MobileNavigationMenu from "@/src/components/navigation/MobileNavigationMenu";

const coachLinks = [
  { label: "Studies", href: "/studies" },
  { label: "Games", href: "/games" },
  { label: "Students", href: "/students" },
  { label: "Comments", href: "/comments" },
];

export default function AppNav({
  role,
  name,
  demoMode = false,
  newCommentCount = 0,
  liveActive = false,
  notificationsEnabled = false,
  onEnableNotifications,
}: {
  role: "coach" | "student";
  name: string;
  demoMode?: boolean;
  newCommentCount?: number;
  liveActive?: boolean;
  notificationsEnabled?: boolean;
  onEnableNotifications?: () => void;
}) {
  const pathname = usePathname();
  const mobileLinks =
    role === "coach"
      ? [
          { label: "Dashboard", href: "/dashboard" },
          ...coachLinks.map((link) => ({
            ...link,
            badgeCount:
              link.href === "/comments" ? newCommentCount : undefined,
          })),
          { label: "Settings", href: "/settings" },
        ]
      : [
          { label: "My studies", href: "/my-studies" },
          { label: "Settings", href: "/settings" },
        ];

  return (
    <header className="app-nav">
      <Link
        href={role === "coach" ? "/dashboard" : "/my-studies"}
        aria-label="ChessStudy home"
        className="app-nav__brand"
      >
        <span className="app-nav__mark" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </span>
        <span>chessstudy</span>
      </Link>

      {role === "student" && liveActive && (
        <span className="student-live-pill">
          <span aria-hidden="true" /> LIVE
        </span>
      )}

      <nav className="app-nav__links" aria-label={`${role} navigation`}>
        {role === "coach" ? (
          coachLinks.map((link) => (
            <NavigationLink
              key={link.href}
              href={link.href}
              label={link.label}
              pathname={pathname}
              badgeCount={
                link.href === "/comments" ? newCommentCount : undefined
              }
            />
          ))
        ) : (
          <NavigationLink
            href="/my-studies"
            label="My studies"
            pathname={pathname}
          />
        )}
      </nav>

      {role === "coach" ? (
        <Link
          href="/settings"
          aria-label={`Account settings for ${name}`}
          className="app-nav__account app-nav__desktop-account"
        >
          {name}
        </Link>
      ) : (
        <>
          <span className="app-nav__account app-nav__desktop-account">
            {name} · Student
          </span>
          <NavigationLink
            href="/settings"
            label="Settings"
            pathname={pathname}
            className="app-nav__desktop-account"
          />
          {!demoMode && (
            <SignOutForm className="app-nav__signout app-nav__signout-desktop" />
          )}
        </>
      )}

      <MobileNavigationMenu
        role={role}
        name={name}
        links={mobileLinks}
        notificationsEnabled={notificationsEnabled}
        onEnableNotifications={onEnableNotifications}
      >
        {role === "student" && !demoMode && (
          <SignOutForm className="app-nav__signout" />
        )}
      </MobileNavigationMenu>
    </header>
  );
}

function NavigationLink({
  href,
  label,
  pathname,
  badgeCount,
  className = "",
}: {
  href: string;
  label: string;
  pathname: string;
  badgeCount?: number;
  className?: string;
}) {
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      aria-label={badgeCount ? `${label}, ${badgeCount} new` : undefined}
      className={`app-nav__link ${className}`.trim()}
    >
      {label}
      {!!badgeCount && (
        <span className="app-nav__badge" aria-hidden="true">
          {badgeCount > 99 ? "99+" : badgeCount}
        </span>
      )}
    </Link>
  );
}