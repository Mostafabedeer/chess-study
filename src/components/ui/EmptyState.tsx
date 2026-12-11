import { useId, type ReactNode } from "react";

export default function EmptyState({
  title,
  description,
  action,
  className = "",
}: {
  title: string;
  description: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const titleId = useId();

  return (
    <section
      className={`ui-empty-state ${className}`.trim()}
      aria-labelledby={titleId}
    >
      <h2 id={titleId} className="ui-empty-state__title">
        {title}
      </h2>
      <p className="ui-empty-state__description">{description}</p>
      {action}
    </section>
  );
}