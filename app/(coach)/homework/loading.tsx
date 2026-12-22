import { PageContainer, Skeleton } from "@/src/components/ui";

export default function HomeworkLoading() {
  return (
    <PageContainer className="homework-list-page">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="mt-3 h-6 w-96 max-w-full" />
      <Skeleton className="mt-8 h-14 w-full" />
      <Skeleton className="mt-6 h-72 w-full" />
    </PageContainer>
  );
}