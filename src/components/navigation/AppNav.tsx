"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import SignOutForm from "@/src/components/auth/SignOutForm";
import MobileNavigationMenu, {
  type MobileNavigationLink,
} from "@/src/components/navigation/MobileNavigationMenu";

type CoachNavigationLink =
  | { label: string; href: string }
  | { label: string; children: { label: string; href: string }[] };

const coachLinks: CoachNavigationLink[] = [
  { label: "Studies", href: "/studies" },
  { label: "Games", href: "/games" },
  { label: "Board editor", href: "/board-editor" },
  { label: "Students", href: "/students" },
  { label: "Homework", href: "/homework" },
  { label: "Comments", href: "/comments" },
  { label: "Exercises", href: "/exercises" },
];

export default function AppNav({
  role,
  name,
  demoMode = false,
  newCommentCount = 0,
  homeworkReviewCount = 0,
  studentHomeworkCount = 0,
  liveActive = false,
  notificationsEnabled = false,
  onEnableNotifications,
}: {
  role: "coach" | "student";
  name: string;
  demoMode?: boolean;
  newCommentCount?: number;
  homeworkReviewCount?: number;
  studentHomeworkCount?: number;
  liveActive?: boolean;
  notificationsEnabled?: boolean;
  onEnableNotifications?: () => void;
}) {
  const pathname = usePathname();
  const mobileLinks: MobileNavigationLink[] =
    role === "coach"
      ? [
          { label: "Dashboard", href: "/dashboard" },
          ...coachLinks.flatMap((link): MobileNavigationLink[] => {
            if ("children" in link) {
              return link.children.map((child) => ({ ...child, group: link.label }));
            }
            return [{
                  ...link,
                  badgeCount:
                    link.href === "/comments"
                      ? newCommentCount
                      : link.href === "/homework"
                        ? homeworkReviewCount
                        : undefined,
                  badgeDescription: link.href === "/homework" ? "submissions to review" : undefined,
                }];
          }),
          { label: "Settings", href: "/settings" },
        ]
      : [
          { label: "My studies", href: "/my-studies" },
          {
            label: "Homework",
            href: "/homework",
            badgeCount: studentHomeworkCount,
            badgeDescription: "new or due soon",
          },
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
            "children" in link ? (
              <NavigationGroup
                key={link.label}
                label={link.label}
                items={link.children}
                pathname={pathname}
              />
            ) : (
              <NavigationLink
                key={link.href}
                href={link.href}
                label={link.label}
                pathname={pathname}
                badgeCount={
                  link.href === "/comments"
                    ? newCommentCount
                    : link.href === "/homework"
                      ? homeworkReviewCount
                      : undefined
                }
                badgeDescription={link.href === "/homework" ? "submissions to review" : undefined}
              />
            )
          ))
        ) : (
          <>
            <NavigationLink
              href="/my-studies"
              label="My studies"
              pathname={pathname}
            />
            <NavigationLink
              href="/homework"
              label="Homework"
              pathname={pathname}
              badgeCount={studentHomeworkCount}
              badgeDescription="new or due soon"
            />
          </>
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

function NavigationGroup({
  label,
  items,
  pathname,
  badgeCount,
}: {
  label: string;
  items: { label: string; href: string }[];
  pathname: string;
  badgeCount?: number;
}) {
  const active = items.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  return (
    <details className="app-nav__group">
      <summary
        className="app-nav__link"
        aria-current={active ? "page" : undefined}
      >
        {label}
        {!!badgeCount && <span className="app-nav__badge" aria-hidden="true">{badgeCount > 99 ? "99+" : badgeCount}</span>}
      </summary>
      <div className="app-nav__submenu">
        {items.map((item) => (
          <NavigationLink
            key={item.href}
            href={item.href}
            label={item.label}
            pathname={pathname}
          />
        ))}
      </div>
    </details>
  );
}

function NavigationLink({
  href,
  label,
  pathname,
  badgeCount,
  badgeDescription,
  className = "",
}: {
  href: string;
  label: string;
  pathname: string;
  badgeCount?: number;
  badgeDescription?: string;
  className?: string;
}) {
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      aria-label={badgeCount ? `${label}, ${badgeCount} ${badgeDescription ?? "new"}` : undefined}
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