"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type MobileNavigationLink = {
  label: string;
  href: string;
  badgeCount?: number;
};

export default function MobileNavigationMenu({
  role,
  name,
  links,
  children,
  notificationsEnabled = false,
  onEnableNotifications,
}: {
  role: "coach" | "student";
  name: string;
  links: MobileNavigationLink[];
  children?: ReactNode;
  notificationsEnabled?: boolean;
  onEnableNotifications?: () => void;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = `mobile-${role}-navigation`;

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <div className="mobile-nav">
      <div className="mobile-nav__actions">
        {role === "student" && onEnableNotifications && (
          <button
            type="button"
            aria-label={
              notificationsEnabled
                ? "Live-session notifications are enabled"
                : "Enable live-session notifications"
            }
            onClick={onEnableNotifications}
            className="mobile-nav__notifications"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
              <path d="M10 21h4" />
            </svg>
          </button>
        )}
        <button
          ref={buttonRef}
          type="button"
          aria-label={
            open
              ? "Close navigation menu"
              : role === "student"
                ? `Open navigation menu for ${name}`
                : "Open navigation menu"
          }
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((current) => !current)}
          className={`mobile-nav__toggle${role === "student" ? " mobile-nav__toggle--avatar" : ""}`}
        >
          {role === "student" ? (
            <span className="mobile-nav__avatar" aria-hidden="true">
              {getInitials(name)}
            </span>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="h-5 w-5"
            >
              {open ? (
                <path d="m6 6 12 12M18 6 6 18" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          )}
        </button>
      </div>
      <div
        id={menuId}
        hidden={!open}
        className="mobile-nav__menu"
      >
        <div className="mobile-nav__identity">
          <p className="mobile-nav__identity-name">{name}</p>
          <p className="mobile-nav__identity-role">{role}</p>
        </div>
        <nav aria-label={`${role} navigation`}>
          <ul className="mobile-nav__list">
            {links.map((link) => {
              const active =
                pathname === link.href ||
                pathname.startsWith(`${link.href}/`);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    aria-label={
                      link.badgeCount
                        ? `${link.label}, ${link.badgeCount} new`
                        : undefined
                    }
                    onClick={() => setOpen(false)}
                    className="mobile-nav__link"
                  >
                    <span>{link.label}</span>
                    {!!link.badgeCount && (
                      <span
                        aria-hidden="true"
                        className="inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-accent-text"
                      >
                        {link.badgeCount > 99 ? "99+" : link.badgeCount}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        {children && (
          <div className="mobile-nav__extra">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return initials || "S";
}
