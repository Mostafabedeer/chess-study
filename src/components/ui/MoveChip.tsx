import type { HTMLAttributes, ReactNode } from "react";

export type MoveQuality =
  | "blunder"
  | "mistake"
  | "inaccuracy"
  | "dubious"
  | "good"
  | "brilliant";

export default function MoveChip({
  quality,
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  quality?: MoveQuality;
  children: ReactNode;
}) {
  return (
    <span
      className={`ui-move-chip${quality ? ` ui-move-chip--${quality}` : ""} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  );
}