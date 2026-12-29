import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm px-5 text-[0.9375rem] font-medium leading-tight transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed";
const variants = {
  primary: "bg-olive text-white hover:bg-olive-dark",
  outline: "border border-line-strong text-ink hover:border-ink hover:bg-white",
  quiet: "px-3 text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink",
  danger: "border border-danger text-danger hover:bg-danger-tint",
  light: "bg-ivory text-ink hover:bg-white",
};
export type Variant = keyof typeof variants;
export const buttonClass = (variant: Variant = "primary", className?: string) => cn(base, variants[variant], className);

export function Button({ variant, pending, className, children, disabled, type = "button", ...props }: ComponentProps<"button"> & { variant?: Variant; pending?: boolean }) {
  return (
    <button type={type} className={buttonClass(variant, className)} disabled={disabled || pending} aria-busy={pending || undefined} {...props}>
      {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, className, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}
