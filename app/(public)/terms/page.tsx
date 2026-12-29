import type { Metadata } from "next";
import { Legal } from "@/components/public/legal";
import { openGraph } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "The terms for using BookBully.",
  alternates: { canonical: "/terms" },
  openGraph: openGraph("Terms and Conditions | BookBully", "/terms", "The terms for using BookBully."),
};

export default function TermsPage() {
  return (
    <Legal
      title="Terms and Conditions"
      sections={[
        { heading: "What BookBully is", body: <p>BookBully helps adults build a daily reading habit by recording pages read and time spent without distraction. It does not provide medical, psychological or professional advice, and we make no promise of a particular result.</p> },
        { heading: "Your account", body: <p>BookBully is for people aged 18 and over. Keep your password private and give us an email address you control. One account per person, please.</p> },
        { heading: "Your check-ins", body: <p>The community goal depends on honest numbers. Record what you actually read. We may remove entries or accounts that are clearly false or that interfere with the service.</p> },
        { heading: "What you write", body: <p>Your reflections and notes belong to you. If you submit a response to a community challenge, you allow us to show it to other members without your name. We may decline a response that is abusive, unlawful or off topic.</p> },
        { heading: "Cost", body: <p>Membership is currently free. If that ever changes, we will tell you first and you will not be charged without agreeing to it.</p> },
        { heading: "Ending your membership", body: <p>You can delete your account at any time from the My Account page.</p> },
      ]}
    />
  );
}
