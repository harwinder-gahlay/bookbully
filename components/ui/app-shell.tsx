import type { ReactNode } from "react";
import { NavLinks, type NavItem } from "@/components/ui/nav-links";
import { Logo } from "@/components/ui/logo";
import { SignOutButton } from "@/components/ui/sign-out-button";
import type { Profile } from "@/lib/auth";

type Props = { home: string; label?: string; items: NavItem[]; mobile: ReactNode; profile: Profile; switchLink?: ReactNode; children: ReactNode };

/** Shared frame for the member and founder areas: sidebar on desktop, compact bar on mobile. */
export function AppShell({ home, label, items, mobile, profile, switchLink, children }: Props) {
  return (
    <div className="lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line px-6 py-6 lg:flex">
        <Logo href={home} />
        {label && <p className="text-sm text-muted">{label}</p>}
        <NavLinks items={items} label="Main" className="mt-8 flex-1" />
        {switchLink}
        <div className="mt-4 border-t border-line pt-4">
          <p className="truncate font-medium">{profile.full_name}</p>
          <p className="truncate text-sm text-muted">{profile.email}</p>
          <SignOutButton />
        </div>
      </aside>
      <div className="min-w-0">
        {mobile}
        <main id="main" className="mx-auto w-full max-w-6xl px-5 pb-28 pt-7 sm:px-8 lg:px-12 lg:pb-20 lg:pt-12">{children}</main>
      </div>
    </div>
  );
}
