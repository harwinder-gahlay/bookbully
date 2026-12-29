import type { Metadata } from "next";
import Link from "next/link";
import { AdminMenu } from "@/components/admin/admin-menu";
import { AppShell } from "@/components/ui/app-shell";
import type { NavItem } from "@/components/ui/nav-links";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getResponses } from "@/services/admin";

export const metadata: Metadata = { title: { default: "Founder portal", template: "%s | Founder portal" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireAdmin();
  const { feature_challenges: challenges } = await getSettings();
  const pending = challenges ? (await getResponses({ status: "pending", limit: 1, offset: 0 })).total : 0;
  const items: NavItem[] = [
    { href: "/admin", label: "Overview", icon: "overview" },
    { href: "/admin/analytics", label: "Analytics", icon: "analytics" },
    { href: "/admin/members", label: "Members", icon: "members" },
    { href: "/admin/goals", label: "Community Goals", icon: "goals" },
  ];
  if (challenges) {
    items.push({ href: "/admin/challenges", label: "Weekly Challenges", icon: "challenges" });
    items.push({ href: "/admin/moderation", label: "Moderation", icon: "moderation", badge: pending });
  }
  items.push({ href: "/admin/reports", label: "Reports", icon: "reports" }, { href: "/admin/settings", label: "Settings", icon: "settings" });
  const memberLink = <Link href="/dashboard" className="inline-flex min-h-11 items-center text-[0.9375rem] underline underline-offset-4">Member view</Link>;
  return (
    <AppShell home="/admin" label="Founder portal" items={items} profile={profile} switchLink={memberLink} mobile={<AdminMenu items={items} footer={memberLink} />}>
      {children}
    </AppShell>
  );
}
