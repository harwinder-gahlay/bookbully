import type { Metadata } from "next";
import { Legal } from "@/components/public/legal";
import { openGraph, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What BookBully stores, who can see it and how to delete it.",
  alternates: { canonical: "/privacy" },
  openGraph: openGraph("Privacy Policy | BookBully", "/privacy", "What BookBully stores, who can see it and how to delete it."),
};

export default function PrivacyPage() {
  return (
    <Legal
      title="Privacy Policy"
      sections={[
        { heading: "What we store", body: <ul><li>Your name, email address and time zone, so that you can sign in and your days start and end at the right time.</li><li>Your check-ins: the date, pages read, whether your phone distracted you, and any book name, reflection or word you choose to add.</li><li>Your email address with our newsletter provider, only if you subscribe to the newsletter.</li></ul> },
        { heading: "Who can see it", body: <><p>Other members never see your name, your email or your individual entries. The community page shows totals only. When very few people are taking part, a total can come close to revealing one person&apos;s page count, but never whose it is.</p><p>The BookBully founder can see your name, email, check-in dates, page counts, distraction answers and calculated statistics in order to run the service. Your reflections, words and book names are not shown in the founder portal.</p><p>If you respond to a community challenge, the founder reviews the text and approved responses appear without your name.</p></> },
        { heading: "Services we use", body: <ul><li>Supabase hosts our database and handles sign-in.</li><li>Netlify hosts the website.</li><li>Beehiiv sends the newsletter to people who subscribe.</li><li>Google Analytics measures use of the site, only if you allow it. We do not send Google your name, your email or anything about your reading.</li></ul> },
        { heading: "Cookies", body: <p>We use the cookies needed to keep you signed in. Analytics cookies are set only after you allow them, and you can change your mind from the footer whenever analytics is in use.</p> },
        { heading: "Keeping and deleting your data", body: <p>We keep your data for as long as you have an account. You can delete your account from the My Account page. That removes your profile, check-ins, books, journal and challenge responses immediately and permanently. Newsletter subscriptions are separate: use the unsubscribe link in any newsletter.</p> },
        { heading: "Contact", body: <p>{site.contactEmail ? <>Questions about your data: <a className="underline" href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.</> : "A contact address for privacy questions will be published here before launch."}</p> },
      ]}
    />
  );
}
