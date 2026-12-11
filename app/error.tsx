"use client";

import { Alert, Button, PageContainer } from "@/src/components/ui";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageContainer width="780" className="ui-state-page">
      <Alert
        title="Something went wrong"
        message="We could not load this page. Please try again."
        action={
          <Button type="button" variant="secondary" onClick={reset}>
            Try again
          </Button>
        }
      />
    </PageContainer>
  );
}
