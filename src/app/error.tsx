"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PageContainer>
      <title>Something went wrong · Task Manager</title>
      <EmptyState
        headingLevel={1}
        icon={TriangleAlert}
        title="Something went wrong"
        description="An unexpected error stopped this page from loading. Try again."
        action={<Button onClick={reset}>Try again</Button>}
      />
    </PageContainer>
  );
}
