import type { HTMLAttributes, ReactNode } from "react";

export type PillCategory =
  | "opening"
  | "tactics"
  | "endgame"
  | "middlegame"
  | "strategy";

export default function Pill({
  category,
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  category?: PillCategory;
  children: ReactNode;
}) {
  return (
    <span
      className={`ui-pill ui-pill--${category ?? "default"} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  );
}