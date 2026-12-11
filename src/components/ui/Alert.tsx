import type { ReactNode } from "react";

export default function Alert({
  title,
  message,
  action,
  className = "",
}: {
  title: string;
  message: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`ui-alert ${className}`.trim()} role="alert">
      <div className="ui-alert__content">
        <strong className="ui-alert__title">{title}</strong>
        <span className="ui-alert__message">{message}</span>
      </div>
      {action}
    </div>
  );
}