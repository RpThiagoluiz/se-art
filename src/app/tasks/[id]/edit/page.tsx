import { TRPCError } from "@trpc/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { EditTaskForm } from "@/features/tasks/components/edit-task-form";
import { getQueryClient, HydrateClient, trpc } from "@/trpc/server";

export const metadata: Metadata = { title: "Edit task" };

interface EditTaskPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditTaskPage({ params }: EditTaskPageProps) {
  const { id } = await params;

  try {
    await getQueryClient().fetchQuery(trpc.task.getById.queryOptions({ id }));
  } catch (error) {
    if (isMissingTask(error)) notFound();
    throw error;
  }

  return (
    <PageContainer width="form">
      <PageHeader
        title="Edit task"
        description="Update the details or move it to another status."
        back={{ href: "/tasks", label: "Tasks" }}
      />
      <HydrateClient>
        <EditTaskForm id={id} />
      </HydrateClient>
    </PageContainer>
  );
}

function isMissingTask(error: unknown) {
  return (
    error instanceof TRPCError &&
    (error.code === "NOT_FOUND" || error.code === "BAD_REQUEST")
  );
}
