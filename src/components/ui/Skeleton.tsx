import type { CSSProperties } from "react";

export default function Skeleton({
  width = "100%",
  height = "14px",
  className = "",
  label = "Loading",
}: {
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={`ui-skeleton ${className}`.trim()}
      style={{ width, height }}
      role="status"
      aria-label={label}
    />
  );
}