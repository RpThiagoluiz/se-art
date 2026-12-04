import { PageHeader } from "@/components/layout/page-header";
import { NewTaskLink } from "./new-task-link";

export function TasksPageHeader() {
  return (
    <PageHeader
      title="Tasks"
      description="Newest first."
      actions={<NewTaskLink />}
    />
  );
}
