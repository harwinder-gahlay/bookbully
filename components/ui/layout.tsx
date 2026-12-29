import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function PageHeader({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {children && <p className="mt-2 text-muted">{children}</p>}
      </div>
      {action}
    </header>
  );
}

export function Panel({ title, note, action, children, className }: { title?: string; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-md border border-line bg-white p-5 sm:p-7", className)}>
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <div>
            {title && <h2 className="text-xl">{title}</h2>}
            {note && <p className="mt-1 text-sm text-muted">{note}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** A row of figures separated by rules rather than boxed one by one. */
export function Figures({ items, className }: { items: { label: string; value: ReactNode; note?: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-6 gap-y-7 border-y border-line py-6 lg:grid-cols-4 lg:gap-x-0 lg:divide-x lg:divide-line", className)}>
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-col lg:px-6 lg:first:pl-0">
          <dt className="text-sm text-muted">{item.label}</dt>
          <dd className="figure mt-1 text-3xl sm:text-4xl">{item.value}</dd>
          {item.note && <dd className="mt-1 text-sm text-muted">{item.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

const tones = { good: "border-olive bg-olive-tint", neutral: "border-line bg-beige", bad: "border-danger bg-danger-tint text-danger" };
export function Tag({ tone = "neutral", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={cn("inline-block whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-medium", tones[tone])}>{children}</span>;
}

export const th = "whitespace-nowrap border-b border-line-strong px-3 py-3 text-left text-sm font-medium text-muted first:pl-0 last:pr-0";
export const td = "border-b border-line px-3 py-3.5 align-top text-[0.9375rem] first:pl-0 last:pr-0";
