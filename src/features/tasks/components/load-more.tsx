import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

const PRELOAD_DISTANCE = "400px";

export interface LoadMoreProps {
  hasMore: boolean;
  isLoading: boolean;
  failed: boolean;
  showEnd: boolean;
  onLoadMore: () => void;
}

export function LoadMore({
  hasMore,
  isLoading,
  failed,
  showEnd,
  onLoadMore,
}: LoadMoreProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const canAutoLoad = hasMore && !isLoading && !failed;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !canAutoLoad) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onLoadMore();
      },
      { rootMargin: `0px 0px ${PRELOAD_DISTANCE} 0px` },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [canAutoLoad, onLoadMore]);

  const status = isLoading
    ? "Loading more tasks…"
    : showEnd
      ? "You're all caught up"
      : "";

  return (
    <div ref={sentinelRef} className="flex flex-col items-center gap-3 py-4">
      <p
        role="status"
        className={showEnd && !isLoading ? "text-sm text-muted" : "sr-only"}
      >
        {status}
      </p>
      {failed && (
        <>
          <p role="alert" className="text-sm text-danger-strong">
            Couldn&apos;t load more tasks.
          </p>
          <Button variant="secondary" onClick={onLoadMore}>
            Try again
          </Button>
        </>
      )}
      {canAutoLoad && (
        <Button variant="secondary" onClick={onLoadMore}>
          Load more
        </Button>
      )}
    </div>
  );
}
