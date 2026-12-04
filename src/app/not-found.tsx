import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PageContainer>
      <EmptyState
        headingLevel={1}
        icon={SearchX}
        title="Page not found"
        description="The page you're looking for doesn't exist or was moved."
        action={<ButtonLink href="/tasks">Back to tasks</ButtonLink>}
      />
    </PageContainer>
  );
}
