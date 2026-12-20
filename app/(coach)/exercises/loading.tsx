import { Card, PageContainer, Skeleton } from "@/src/components/ui";

export default function ExercisesLoading() {
  return (
    <PageContainer className="exercise-library-page" aria-busy="true">
      <Skeleton className="h-12 w-56" />
      <Skeleton className="mt-3 h-6 w-80" />
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index}>
            <Skeleton className="aspect-square w-full" />
            <Skeleton className="mt-5 h-6 w-3/4" />
            <Skeleton className="mt-3 h-4 w-1/2" />
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}