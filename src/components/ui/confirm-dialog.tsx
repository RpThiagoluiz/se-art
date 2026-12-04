"use client";

import {
  useEffect,
  useId,
  useRef,
  type ComponentProps,
  type MouseEvent,
  type SyntheticEvent,
} from "react";
import { cn } from "@/lib/cn";
import { Alert } from "./alert";
import { Button, type ButtonVariant } from "./button";

export interface ConfirmDialogProps extends Omit<
  ComponentProps<"dialog">,
  "open" | "title" | "onCancel" | "onClose" | "children" | "ref"
> {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: ButtonVariant;
  isPending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  confirmVariant = "danger",
  isPending = false,
  error,
  onConfirm,
  onCancel,
  className,
  ...props
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    if (isPending) event.preventDefault();
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget && !isPending)
      event.currentTarget.close();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={handleCancel}
      onClose={onCancel}
      onClick={handleBackdropClick}
      className={cn(
        "m-auto w-full rounded-2xl border bg-surface-raised p-0 text-foreground shadow-xl backdrop:bg-foreground/40 sm:max-w-md",
        "motion-safe:backdrop:animate-fade-in motion-safe:open:animate-dialog-in",
        className,
      )}
      {...props}
    >
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-col gap-2">
          <h2 id={titleId} className="text-base font-medium break-words">
            {title}
          </h2>
          <p id={descriptionId} className="text-sm text-muted">
            {description}
          </p>
        </div>
        {error && <Alert>{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onCancel} disabled={isPending}>
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            onClick={onConfirm}
            isLoading={isPending}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
