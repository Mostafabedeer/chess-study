"use client";

import Link from "next/link";

export type ChapterListItem = {
  number: number | string;
  title: string;
  meta: string;
  href: string;
  active?: boolean;
};

export default function ChapterList({
  items,
  variant = "list",
  className = "",
}: {
  items: ChapterListItem[];
  variant?: "sidebar" | "list";
  className?: string;
}) {
  return (
    <ol className={`ui-chapter-list ui-chapter-list--${variant} ${className}`.trim()}>
      {items.map((item) => (
        <li key={`${item.number}-${item.href}`}>
          <Link
            href={item.href}
            className="ui-chapter-list__link"
            aria-current={item.active ? "page" : undefined}
          >
            <span className="ui-chapter-list__number">
              {typeof item.number === "number"
                ? String(item.number).padStart(2, "0")
                : item.number}
            </span>
            <span className="ui-chapter-list__title">{item.title}</span>
            <span className="ui-chapter-list__meta">{item.meta}</span>
            <span className="ui-chapter-list__chevron" aria-hidden="true">
              ›
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}