import type { ReactNode } from "react";
import Card from "@/src/components/ui/Card";

export default function AuthShell({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <main className="auth-page">
      <Card
        as="section"
        className={`auth-card ${className}`.trim()}
        aria-labelledby="auth-title"
      >
        <div className="auth-brand">
          <span className="auth-brand__mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span>chessstudy</span>
        </div>
        <header className="auth-card__header">
          <h1 id="auth-title" className="auth-card__title">
            {title}
          </h1>
          <p className="auth-card__subtitle">{subtitle}</p>
        </header>
        {children}
      </Card>
    </main>
  );
}