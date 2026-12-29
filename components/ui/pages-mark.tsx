import { cn } from "@/lib/cn";

/**
 * The daily goal drawn as a fore-edge: one upright leaf for each page of the goal,
 * filled as pages are read. Used wherever today's progress appears.
 */
export function PagesMark({ pages, goal, className }: { pages: number; goal: number; className?: string }) {
  const leaves = Math.min(goal, 40);
  const filled = Math.min(leaves, Math.floor((pages / goal) * leaves));
  return (
    <div role="img" aria-label={`${pages} of ${goal} pages today`} className={cn("flex h-16 items-end gap-[3px] sm:gap-1.5", className)}>
      {Array.from({ length: leaves }, (_, i) => (
        <span key={i} className={cn("h-full flex-1 rounded-t-[2px] border transition-colors duration-300", i < filled ? "border-olive bg-olive" : "border-line-strong bg-transparent")} />
      ))}
    </div>
  );
}
