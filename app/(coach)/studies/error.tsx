"use client";

import { Alert, Button, PageContainer } from "@/src/components/ui";

export default function StudiesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageContainer width="1040" className="ui-state-page">
      <Alert
        title="Could not load studies"
        message="Check your connection and try again."
        action={
          <Button type="button" variant="secondary" onClick={reset}>
            Try again
          </Button>
        }
      />
    </PageContainer>
  );
}
