"use client";

import {
  BookOpen, ChartColumn, ChartNoAxesColumn, Flag, House, Inbox, Library, NotebookPen, PencilLine, FileDown, Settings, User, Users, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const icons = {
  overview: House, checkin: PencilLine, community: ChartNoAxesColumn, books: Library, learning: NotebookPen, account: User,
  analytics: ChartColumn, members: Users, goals: Flag, challenges: BookOpen, moderation: Inbox, reports: FileDown, settings: Settings,
} satisfies Record<string, LucideIcon>;
export type NavItem = { href: string; label: string; short?: string; icon: keyof typeof icons; badge?: number };

const useIsCurrent = () => {
  const path = usePathname();
  return (href: string) => path === href || (href !== "/admin" && path.startsWith(`${href}/`));
};

export function NavLinks({ items, label, className, onNavigate }: { items: NavItem[]; label: string; className?: string; onNavigate?: () => void }) {
  const isCurrent = useIsCurrent();
  return (
    <nav aria-label={label} className={className}>
      <ul className="space-y-0.5">
        {items.map(({ href, label: text, icon, badge }) => {
          const Icon = icons[icon];
          const current = isCurrent(href);
          return (
            <li key={href}>
              <Link href={href} onClick={onNavigate} aria-current={current ? "page" : undefined} className={cn("-mx-3 flex min-h-11 items-center gap-3 rounded-sm px-3 text-[0.9375rem] transition-colors", current ? "bg-olive-tint font-medium" : "text-muted hover:bg-beige hover:text-ink")}>
                <Icon aria-hidden className="size-[1.15rem]" strokeWidth={1.6} />
                <span className="flex-1">{text}</span>
                {!!badge && <span className="text-sm">{badge}<span className="sr-only"> waiting</span></span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Four destinations within thumb reach. */
export function TabBar({ items }: { items: NavItem[] }) {
  const isCurrent = useIsCurrent();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-lg">
        {items.map(({ href, label, short, icon }) => {
          const Icon = icons[icon];
          const current = isCurrent(href);
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link href={href} aria-current={current ? "page" : undefined} className={cn("flex min-h-16 flex-col items-center justify-center gap-1 border-t-2 text-xs", current ? "border-olive font-medium text-ink" : "border-transparent text-muted")}>
                <Icon aria-hidden className="size-5" strokeWidth={1.6} />
                {short ?? label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
