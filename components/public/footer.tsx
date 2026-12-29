import Link from "next/link";
import { AnalyticsChoiceLink } from "@/components/analytics/analytics";
import { Logo } from "@/components/ui/logo";
import { site } from "@/lib/site";

const link = "inline-flex min-h-11 items-center text-[0.9375rem] underline-offset-4 hover:underline sm:min-h-9";

export function PublicFooter() {
  return (
    <footer className="border-t border-line">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-2 max-w-xs text-muted">10 pages a day. A stronger mind for life.</p>
          {site.contactEmail && <a className={link} href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>}
          {site.social.length > 0 && (
            <ul className="mt-2 flex gap-5">{site.social.map((s) => <li key={s.url}><a className={link} href={s.url} rel="noreferrer">{s.label}</a></li>)}</ul>
          )}
        </div>
        <nav aria-label="Footer">
          <ul>
            <li><Link className={link} href="/#how-it-works">How It Works</Link></li>
            <li><Link className={link} href="/#community">Community</Link></li>
            <li><Link className={link} href="/#about">About</Link></li>
            <li><Link className={link} href="/login">Member Login</Link></li>
          </ul>
        </nav>
        <nav aria-label="Legal">
          <ul>
            <li><Link className={link} href="/privacy">Privacy Policy</Link></li>
            <li><Link className={link} href="/terms">Terms and Conditions</Link></li>
            <li><AnalyticsChoiceLink className={link} /></li>
          </ul>
        </nav>
      </div>
      <p className="wrap border-t border-line py-6 text-sm text-muted">© {new Date().getFullYear()} BookBully. All rights reserved.</p>
    </footer>
  );
}
