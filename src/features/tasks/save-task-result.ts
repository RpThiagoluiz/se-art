import {
  getErrorMessage,
  getFieldErrors,
  hasErrorCode,
} from "@/lib/get-error-message";

const TASK_FORM_FIELDS = ["title", "description"] as const;

export type TaskFormField = (typeof TASK_FORM_FIELDS)[number];

export type SaveTaskResult =
  | { status: "saved" }
  | { status: "not-found" }
  | {
      status: "failed";
      message: string;
      fieldErrors: Partial<Record<TaskFormField, string>>;
    };

export function toSaveTaskFailure(
  error: unknown,
  fallback: string,
): SaveTaskResult {
  if (hasErrorCode(error, "NOT_FOUND")) return { status: "not-found" };

  const serverFieldErrors = getFieldErrors(error);
  const fieldErrors: Partial<Record<TaskFormField, string>> = {};
  for (const field of TASK_FORM_FIELDS) {
    const message = serverFieldErrors[field]?.[0];
    if (message) fieldErrors[field] = message;
  }

  return {
    status: "failed",
    message: getErrorMessage(error, fallback),
    fieldErrors,
  };
}
