import { DomainError } from "@/server/errors/domain-error";

export class TaskNotFoundError extends DomainError {
  readonly kind = "not_found";

  constructor(readonly taskId: string) {
    super("Task not found");
  }
}

export class InvalidTaskCursorError extends DomainError {
  readonly kind = "invalid_input";

  constructor() {
    super("Invalid pagination cursor");
  }
}
