import type { Metadata } from "next";
import { DeleteAccount, EmailForm, PasswordForm, ProfileForm } from "@/components/member/account-forms";
import { PageHeader } from "@/components/ui/layout";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { requireMember } from "@/lib/auth";
import { timezoneOptions } from "@/lib/timezones";

export const metadata: Metadata = { title: "My Account" };

const row = "grid gap-x-12 gap-y-5 border-t border-line py-9 md:grid-cols-[15rem_minmax(0,28rem)]";

export default async function AccountPage() {
  const profile = await requireMember();
  return (
    <div>
      <PageHeader title="My account" />
      <div className="mt-10">
        <section className={row}><h2 className="text-xl">Your details</h2><ProfileForm name={profile.full_name} timezone={profile.timezone} options={timezoneOptions(profile.timezone)} /></section>
        <section className={row}><h2 className="text-xl">Email address</h2><EmailForm email={profile.email} /></section>
        <section className={row}><h2 className="text-xl">Password</h2><PasswordForm email={profile.email} /></section>
        <section className={row}><h2 className="text-xl">Log out</h2><SignOutButton /></section>
        <section className={row}><h2 className="text-xl">Delete account</h2><DeleteAccount email={profile.email} /></section>
      </div>
    </div>
  );
}
