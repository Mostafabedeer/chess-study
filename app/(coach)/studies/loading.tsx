import { Card, PageContainer, PageHeader, Skeleton } from "@/src/components/ui";

export default function StudiesLoading() {
  return (
    <PageContainer
      width="1100"
      className="ui-state-page"
      aria-label="Loading studies"
      aria-busy="true"
    >
      <PageHeader title="Loading" />
      <div className="mb-5 flex gap-2">
        {[96, 112, 132, 104].map((width, index) => (
          <Skeleton key={index} width={`${width}px`} height="40px" />
        ))}
      </div>
      <div className="ui-state-skeleton-grid">
        {Array.from({ length: 6 }, (_, index) => (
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
