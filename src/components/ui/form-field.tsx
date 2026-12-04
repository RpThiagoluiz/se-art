import { CircleAlert } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface FormFieldControlProps {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
}

export interface FormFieldProps extends Omit<
  ComponentProps<"div">,
  "children"
> {
  label: string;
  optional?: boolean;
  error?: string;
  count?: { value: number; max: number };
  children: (control: FormFieldControlProps) => ReactNode;
}

const COUNT_WARNING_RATIO = 0.9;

export function FormField({
  label,
  optional = false,
  error,
  count,
  children,
  className,
  ...props
}: FormFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const countId = `${id}-count`;
  const describedBy =
    [error && errorId, count && countId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)} {...props}>
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {optional && (
          <>
            {" "}
            <span className="font-normal text-muted">(optional)</span>
          </>
        )}
      </label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {/* Reserved so a message never moves the controls below: docs/architecture/frontend.md#forms */}
      <div className="flex min-h-5 items-start gap-3 text-sm">
        {error && (
          <p id={errorId} className="flex gap-1.5 text-danger-strong">
            <span className="flex h-5 shrink-0 items-center">
              <CircleAlert aria-hidden="true" className="size-4" />
            </span>
            {error}
          </p>
        )}
        {count && (
          <p
            id={countId}
            className={cn(
              "ml-auto shrink-0 tabular-nums",
              count.value >= count.max * COUNT_WARNING_RATIO
                ? "text-warning"
                : "text-muted",
            )}
          >
            {count.value}/{count.max}
          </p>
        )}
      </div>
    </div>
  );
}
