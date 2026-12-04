import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const toneClasses = {
  default: "text-muted hover:bg-surface-hover hover:text-foreground",
  danger: "text-muted hover:bg-danger-soft hover:text-danger-strong",
} as const;

export type IconButtonTone = keyof typeof toneClasses;

interface IconButtonStyleOptions {
  tone?: IconButtonTone;
  className?: string;
}

export function iconButtonClasses({
  tone = "default",
  className,
}: IconButtonStyleOptions = {}) {
  return cn(
    "inline-flex size-11 shrink-0 items-center justify-center rounded-lg motion-safe:transition motion-safe:duration-100 motion-safe:active:scale-95",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong",
    "disabled:pointer-events-none disabled:opacity-60",
    toneClasses[tone],
    className,
  );
}

export interface IconButtonProps
  extends
    Omit<ComponentProps<"button">, "children" | "aria-label">,
    Omit<IconButtonStyleOptions, "className"> {
  icon: LucideIcon;
  label: string;
}

export function IconButton({
  icon: Icon,
  label,
  tone,
  className,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={iconButtonClasses({ tone, className })}
      {...props}
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  );
}

export interface IconButtonLinkProps
  extends
    Omit<ComponentProps<typeof Link>, "children" | "aria-label">,
    Omit<IconButtonStyleOptions, "className"> {
  icon: LucideIcon;
  label: string;
}

export function IconButtonLink({
  icon: Icon,
  label,
  tone,
  className,
  ...props
}: IconButtonLinkProps) {
  return (
    <Link
      aria-label={label}
      title={label}
      className={iconButtonClasses({ tone, className })}
      {...props}
    >
      <Icon aria-hidden="true" className="size-5" />
    </Link>
  );
}
