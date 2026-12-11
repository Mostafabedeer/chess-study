import { Card, PageContainer, PageHeader, Skeleton } from "@/src/components/ui";

export default function GamesLoading() {
  return (
    <PageContainer
      width="1100"
      className="ui-state-page"
      aria-busy="true"
      aria-label="Loading games"
    >
      <PageHeader title="Loading" />
      <Card className="mb-6 grid gap-3">
        <Skeleton width="32%" height="18px" />
        <Skeleton height="46px" />
      </Card>
      <Card className="ui-state-skeleton-card">
        <Skeleton width="70%" height="24px" />
        <Skeleton height="280px" />
      </Card>
    </PageContainer>
  );
}
