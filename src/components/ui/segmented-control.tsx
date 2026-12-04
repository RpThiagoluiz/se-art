import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export interface SegmentedControlOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> extends Omit<
  ComponentProps<"input">,
  "type" | "id" | "value" | "defaultValue" | "defaultChecked" | "children"
> {
  legend: string;
  options: readonly SegmentedControlOption<T>[];
  defaultValue?: T;
}

export function SegmentedControl<T extends string>({
  legend,
  options,
  defaultValue,
  className,
  ...inputProps
}: SegmentedControlProps<T>) {
  return (
    <fieldset className={className}>
      <legend className="mb-1.5 text-sm font-medium text-foreground">
        {legend}
      </legend>
      <div className="grid grid-cols-3 gap-1 rounded-lg border border-input bg-surface-raised p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center rounded-md px-2 text-center text-sm font-medium text-foreground motion-safe:transition-colors",
              "not-has-checked:hover:bg-surface-hover has-checked:bg-accent-strong has-checked:text-accent-foreground",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-strong",
              "has-disabled:cursor-default has-disabled:opacity-60",
            )}
          >
            <input
              type="radio"
              value={option.value}
              defaultChecked={
                defaultValue === undefined
                  ? undefined
                  : option.value === defaultValue
              }
              className="sr-only"
              {...inputProps}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
