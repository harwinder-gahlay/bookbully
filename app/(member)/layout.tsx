import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/ui/app-shell";
import { Logo } from "@/components/ui/logo";
import { TabBar, type NavItem } from "@/components/ui/nav-links";
import { requireMember } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const [profile, settings] = [await requireMember(), await getSettings()];
  const optional: NavItem[] = [];
  if (settings.feature_books) optional.push({ href: "/my-books", label: "My Books", icon: "books" });
  if (settings.feature_learning) optional.push({ href: "/learning", label: "Things Learned", icon: "learning" });
  const items: NavItem[] = [
    { href: "/dashboard", label: "Overview", icon: "overview" },
    { href: "/check-in", label: "Daily Check-In", short: "Check-In", icon: "checkin" },
    { href: "/community", label: "Community", icon: "community" },
    ...optional,
    { href: "/account", label: "My Account", short: "Account", icon: "account" },
  ];
  const founderLink = profile.role === "admin" && (
    <Link href="/admin" className="inline-flex min-h-11 items-center text-[0.9375rem] underline underline-offset-4">Founder portal</Link>
  );
  return (
    <AppShell
      home="/dashboard"
      items={items}
      profile={profile}
      switchLink={founderLink}
      mobile={
        <>
          <header className="border-b border-line lg:hidden">
            <div className="flex h-15 items-center justify-between px-5 sm:px-8"><Logo href="/dashboard" />{founderLink}</div>
            {optional.length > 0 && (
              <nav aria-label="More" className="flex gap-6 border-t border-line px-5 sm:px-8">
                {optional.map((o) => <Link key={o.href} href={o.href} className="inline-flex min-h-11 items-center text-[0.9375rem] underline underline-offset-4">{o.label}</Link>)}
              </nav>
            )}
          </header>
          <TabBar items={items.filter((i) => !optional.includes(i))} />
        </>
      }
    >
      {children}
    </AppShell>
  );
}
