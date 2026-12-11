import { Card, PageContainer, PageHeader, Skeleton } from "@/src/components/ui";

export default function Loading() {
  return (
    <PageContainer
      width="1100"
      className="ui-state-page"
      aria-label="Loading page"
      aria-busy="true"
    >
      <PageHeader title="Loading" />
      <div className="ui-state-skeleton-grid">
        {Array.from({ length: 3 }, (_, index) => (
          <Card key={index} className="ui-state-skeleton-card">
            <Skeleton width="38%" />
            <Skeleton width="72%" height="24px" />
            <Skeleton width="54%" />
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}
