import type { HTMLAttributes, ReactNode } from "react";

export default function Card({
  as: Element = "section",
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLElement> & {
  as?: "article" | "div" | "section";
  children: ReactNode;
}) {
  return (
    <Element className={`ui-card ${className}`.trim()} {...props}>
      {children}
    </Element>
  );
}