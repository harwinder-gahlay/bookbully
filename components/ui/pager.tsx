import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export function Pager({ page, total, size, path, query }: { page: number; total: number; size: number; path: string; query: Record<string, string> }) {
  const pages = Math.ceil(total / size);
  if (pages <= 1) return null;
  const href = (n: number) => `${path}?${new URLSearchParams({ ...Object.fromEntries(Object.entries(query).filter(([, v]) => v)), page: String(n) })}`;
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
      {page > 1 ? <Link href={href(page - 1)} className={buttonClass("outline")}>Previous</Link> : <span />}
      <p className="text-sm text-muted">Page {Math.min(page, pages)} of {pages}</p>
      {page < pages ? <Link href={href(page + 1)} className={buttonClass("outline")}>Next</Link> : <span />}
    </nav>
  );
}
