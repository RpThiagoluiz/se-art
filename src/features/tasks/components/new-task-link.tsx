import { Plus } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export function NewTaskLink() {
  return (
    <ButtonLink href="/tasks/new" variant="accent">
      <Plus aria-hidden="true" className="size-4" />
      New task
    </ButtonLink>
  );
}
