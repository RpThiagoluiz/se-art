import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./spinner";

// Primitives and tokens: docs/adr/0018-design-tokens-and-ui-primitives.md; guide: docs/frontend/components.md
const variantClasses = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  accent: "bg-accent-strong text-accent-foreground hover:bg-accent-hover",
  secondary:
    "border border-input bg-surface-raised text-foreground hover:bg-surface-hover",
  ghost: "text-foreground hover:bg-surface-hover",
  danger: "bg-danger text-danger-foreground hover:bg-danger-strong",
} as const;

const sizeClasses = {
  md: "h-11 px-4",
  sm: "h-9 px-3",
} as const;

export type ButtonVariant = keyof typeof variantClasses;
export type ButtonSize = keyof typeof sizeClasses;

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: ButtonStyleOptions = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap motion-safe:transition motion-safe:duration-100 motion-safe:active:scale-98",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong",
    "disabled:pointer-events-none disabled:opacity-60",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export interface ButtonProps
  extends ComponentProps<"button">, Omit<ButtonStyleOptions, "className"> {
  isLoading?: boolean;
}

export function Button({
  variant,
  size,
  isLoading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {isLoading && <Spinner />}
      {children}
    </button>
  );
}

export type ButtonLinkProps = ComponentProps<typeof Link> &
  Omit<ButtonStyleOptions, "className">;

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buttonClasses({ variant, size, className })} {...props} />
  );
}
