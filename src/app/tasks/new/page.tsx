import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { CreateTaskForm } from "@/features/tasks/components/create-task-form";

export const metadata: Metadata = { title: "New task" };

export default function NewTaskPage() {
  return (
    <PageContainer width="form">
      <PageHeader
        title="New task"
        description="Only the title is required."
        back={{ href: "/tasks", label: "Tasks" }}
      />
      <CreateTaskForm />
    </PageContainer>
  );
}
