import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Result } from "@/lib/result";

export function Notice({ tone = "info", children, className }: { tone?: "info" | "success" | "error"; children: ReactNode; className?: string }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-sm border px-4 py-3 text-[0.9375rem] leading-relaxed",
        tone === "error" && "border-danger bg-danger-tint text-danger",
        tone === "success" && "border-olive bg-olive-tint text-ink",
        tone === "info" && "border-line bg-beige text-ink",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ResultNotice({ result, className }: { result: Result | null; className?: string }) {
  if (!result) return null;
  if (!result.ok) return <Notice tone="error" className={className}>{result.error}</Notice>;
  return result.message ? <Notice tone="success" className={className}>{result.message}</Notice> : null;
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="border-y border-line py-12 text-center">
      <h2 className="text-2xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-muted">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Progress({ value, label, className }: { value: number; label: string; className?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamped)} className={cn("h-3 overflow-hidden rounded-sm bg-beige", className)}>
      <div className="h-full bg-olive transition-[width] duration-500" style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function PageLoading() {
  return (
    <div role="status" className="animate-pulse space-y-8">
      <span className="sr-only">Loading</span>
      <div className="h-10 w-2/3 max-w-sm bg-beige" />
      <div className="h-44 bg-beige" />
      <div className="h-64 bg-beige" />
    </div>
  );
}
