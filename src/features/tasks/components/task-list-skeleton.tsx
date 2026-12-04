import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export interface TaskListSkeletonProps {
  count?: number;
}

export function TaskListSkeleton({ count = 2 }: TaskListSkeletonProps) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      {Array.from({ length: count }, (_, index) => (
        <Card key={index} className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <Skeleton className="h-5 w-full" />
          <div className="flex h-9 items-center">
            <Skeleton className="h-4 w-24" />
          </div>
        </Card>
      ))}
    </div>
  );
}
