"use client";

import { Alert, Button, PageContainer } from "@/src/components/ui";

export default function GamesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageContainer width="780" className="ui-state-page">
      <Alert
        title="Could not load the games database"
        message={error.message}
        action={
          <Button type="button" onClick={reset}>
            Try again
          </Button>
        }
      />
    </PageContainer>
  );
}
