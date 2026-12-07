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
}: {
  role: "coach" | "student";
  name: string;
  links: MobileNavigationLink[];
  children?: ReactNode;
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
    <div className="relative ml-auto lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-panel text-text outline-none hover:bg-panel-2 focus-visible:ring-2 focus-visible:ring-accent"
      >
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
      </button>
      <div
        id={menuId}
        hidden={!open}
        className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-panel p-3 shadow-xl"
      >
        <div className="mb-2 border-b border-border px-3 pb-3 pt-1">
          <p className="truncate text-sm font-semibold text-text">{name}</p>
          <p className="mt-0.5 text-xs capitalize text-text-muted">{role}</p>
        </div>
        <nav aria-label={`${role} navigation`}>
          <ul className="flex flex-col gap-1">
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
                    className={`flex min-h-11 items-center justify-between rounded-lg px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      active
                        ? "bg-panel-2 text-text"
                        : "text-text-soft hover:bg-panel-2"
                    }`}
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
          <div className="mt-2 border-t border-border px-3 pt-2">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
