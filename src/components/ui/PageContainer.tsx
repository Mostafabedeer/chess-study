import type { HTMLAttributes, ReactNode } from "react";

export default function PageContainer({
  width = "1100",
  as: Element = "main",
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLElement> & {
  width?: "780" | "1040" | "1100";
  as?: "div" | "main" | "section";
  children: ReactNode;
}) {
  return (
    <Element
      className={`ui-page-container ui-page-container--${width} ${className}`.trim()}
      {...props}
    >
      {children}
    </Element>
  );
}