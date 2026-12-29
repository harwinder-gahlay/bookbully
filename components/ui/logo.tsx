import Link from "next/link";
import { cn } from "@/lib/cn";

/** Temporary wordmark. Replace the contents of this link when the brand kit arrives. */
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} aria-label="BookBully home" className={cn("inline-flex min-h-11 items-center font-serif text-[1.45rem] font-semibold tracking-tight", className)}>
      Book<span className="font-medium italic">Bully</span>
    </Link>
  );
}
