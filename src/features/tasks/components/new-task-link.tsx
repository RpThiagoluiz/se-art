import { Plus } from "lucide-react";
import type { Ref } from "react";
import { ButtonLink } from "@/components/ui/button";

export interface NewTaskLinkProps {
  ref?: Ref<HTMLAnchorElement>;
}

export function NewTaskLink({ ref }: NewTaskLinkProps) {
  return (
    <ButtonLink ref={ref} href="/tasks/new" variant="accent">
      <Plus aria-hidden="true" className="size-4" />
      New task
    </ButtonLink>
  );
}
