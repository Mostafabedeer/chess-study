"use client";

import "./globals.css";
import { Alert, Button } from "@/src/components/ui";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans text-text">
        <main className="ui-global-error">
          <Alert
            title="ChessStudy could not start"
            message="An unexpected error occurred. Please try again."
            action={
              <Button type="button" variant="secondary" onClick={reset}>
                Try again
              </Button>
            }
          />
        </main>
      </body>
    </html>
  );
}
