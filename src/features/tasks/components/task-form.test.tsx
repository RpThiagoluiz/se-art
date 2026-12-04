import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { SaveTaskResult } from "../save-task-result";
import type { TaskFormValues } from "../task-form-values";
import { TaskForm } from "./task-form";

type Submit = (values: TaskFormValues) => Promise<SaveTaskResult>;

function renderForm(
  props: Partial<Parameters<typeof TaskForm>[0]> = {},
  submit: Submit = async () => ({ status: "saved" }),
) {
  const onSubmit = vi.fn<Submit>(submit);
  render(<TaskForm submitLabel="Create task" onSubmit={onSubmit} {...props} />);
  return {
    onSubmit,
    title: () => screen.getByRole("textbox", { name: "Title" }),
    description: () =>
      screen.getByRole("textbox", { name: "Description (optional)" }),
    submitButton: () =>
      screen.getByRole("button", { name: /Create task|Saving…/ }),
  };
}

describe("TaskForm", () => {
  it("does not submit without a title: shows the message and focuses the field", async () => {
    const form = renderForm();

    await userEvent.click(form.submitButton());

    expect(form.onSubmit).not.toHaveBeenCalled();
    expect(form.title()).toHaveAttribute("aria-invalid", "true");
    expect(form.title()).toHaveAccessibleDescription("Title is required");
    expect(form.title()).toHaveFocus();
  });

  it("treats a title made only of spaces as missing", async () => {
    const form = renderForm();

    await userEvent.type(form.title(), "   ");
    await userEvent.click(form.submitButton());

    expect(form.onSubmit).not.toHaveBeenCalled();
    expect(form.title()).toHaveAccessibleDescription("Title is required");
  });

  it("shows the title error after leaving the field empty, then clears it while typing", async () => {
    const form = renderForm();

    await userEvent.click(form.title());
    await userEvent.tab();
    expect(form.title()).toHaveAccessibleDescription("Title is required");

    await userEvent.type(form.title(), "B");
    await waitFor(() =>
      expect(form.title()).not.toHaveAttribute("aria-invalid"),
    );
  });

  it("submits the values as typed, without a status: new tasks start as pending", async () => {
    const form = renderForm();

    await userEvent.type(form.title(), "Write release notes");
    await userEvent.type(form.description(), "For version 1.2");
    await userEvent.click(form.submitButton());

    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(form.onSubmit).toHaveBeenCalledWith({
      title: "Write release notes",
      description: "For version 1.2",
    });
  });

  it("lets the edit form change the status", async () => {
    const form = renderForm({
      showStatus: true,
      submitLabel: "Save changes",
      defaultValues: { title: "Draft", description: "", status: "pending" },
    });

    await userEvent.click(screen.getByRole("radio", { name: "In progress" }));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(form.onSubmit).toHaveBeenCalledWith({
      title: "Draft",
      description: "",
      status: "in_progress",
    });
  });

  it("starts with the given values", () => {
    renderForm({
      showStatus: true,
      defaultValues: {
        title: "Existing task",
        description: "Some details",
        status: "completed",
      },
    });

    expect(screen.getByRole("textbox", { name: "Title" })).toHaveValue(
      "Existing task",
    );
    expect(
      screen.getByRole("textbox", { name: "Description (optional)" }),
    ).toHaveValue("Some details");
    expect(screen.getByRole("radio", { name: "Completed" })).toBeChecked();
  });

  it("counts the description against its limit", async () => {
    const form = renderForm();

    await userEvent.type(form.description(), "abc");

    expect(form.description()).toHaveAccessibleDescription("3/1000");
  });

  it("places server validation errors under their fields", async () => {
    const form = renderForm({}, async () => ({
      status: "failed",
      message: "Title is required",
      fieldErrors: { title: "Title is required" },
    }));

    await userEvent.type(form.title(), "x");
    await userEvent.click(form.submitButton());

    await waitFor(() =>
      expect(form.title()).toHaveAccessibleDescription("Title is required"),
    );
    expect(form.title()).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows other failures above the form and clears them on the next submit", async () => {
    let attempt = 0;
    const form = renderForm({}, async () =>
      ++attempt === 1
        ? {
            status: "failed",
            message: "Too many changes in a short time. Try again in 30 s.",
            fieldErrors: {},
          }
        : { status: "saved" },
    );

    await userEvent.type(form.title(), "Write release notes");
    await userEvent.click(form.submitButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many changes in a short time. Try again in 30 s.",
    );

    await userEvent.click(form.submitButton());

    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    );
  });

  it("explains that the task no longer exists, with a way back to the list", async () => {
    const form = renderForm(
      {
        submitLabel: "Save changes",
        defaultValues: { title: "Gone", description: "", status: "pending" },
      },
      async () => ({ status: "not-found" }),
    );

    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This task no longer exists.",
    );
    expect(screen.getByRole("link", { name: "Back to tasks" })).toHaveAttribute(
      "href",
      "/tasks",
    );
    expect(form.onSubmit).toHaveBeenCalledOnce();
  });

  it("shows progress and locks the fields while saving", async () => {
    const request = Promise.withResolvers<SaveTaskResult>();
    const form = renderForm(
      {
        showStatus: true,
        defaultValues: { title: "", description: "", status: "pending" },
      },
      () => request.promise,
    );

    await userEvent.type(form.title(), "Write release notes");
    await userEvent.click(form.submitButton());

    const button = await screen.findByRole("button", { name: "Saving…" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(form.title()).toHaveAttribute("readonly");
    expect(form.description()).toHaveAttribute("readonly");
    expect(screen.getByRole("radio", { name: "Pending" })).toBeDisabled();

    request.resolve({
      status: "failed",
      message: "Something went wrong. Try again.",
      fieldErrors: {},
    });

    expect(
      await screen.findByRole("button", { name: "Create task" }),
    ).toBeEnabled();
    expect(form.title()).not.toHaveAttribute("readonly");
  });

  it("stays locked after saving, while the app navigates away", async () => {
    const form = renderForm();

    await userEvent.type(form.title(), "Write release notes");
    await userEvent.click(form.submitButton());

    await waitFor(() => expect(form.onSubmit).toHaveBeenCalledOnce());
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
  });

  it("links Cancel to the task list", () => {
    renderForm();

    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      "/tasks",
    );
  });
});
