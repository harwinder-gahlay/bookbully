import type { Metadata } from "next";
import Image from "next/image";
import { NewsletterForm } from "@/components/public/newsletter-form";
import { CommunityPreview, DashboardPreview, HeroPreview } from "@/components/public/previews";
import { JoinLink } from "@/components/public/tracked-link";
import { ButtonLink } from "@/components/ui/button";
import { openGraph, site } from "@/lib/site";
import openBook from "@/public/images/open-book-morning.jpg";
import reader from "@/public/images/reading-in-sunlight.jpg";
import stack from "@/public/images/stacked-books.jpg";

export const metadata: Metadata = {
  title: { absolute: site.title },
  alternates: { canonical: "/" },
  openGraph: openGraph(site.title, "/"),
};

const steps = [
  { n: "01", title: "Read", text: "Commit to reading at least 10 pages every day." },
  { n: "02", title: "Check In", text: "Record your pages and whether you stayed distraction-free." },
  { n: "03", title: "Grow", text: "Track your consistency, strengthen your reading habit and contribute to your community." },
];

export default function HomePage() {
  return (
    <>
      <section className="wrap grid items-center gap-x-16 gap-y-12 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-20">
        <div>
          <h1 className="text-[2.6rem] leading-[1.06] sm:text-6xl xl:text-[4rem]"><span className="block">Reclaim your attention. </span><span className="block">Expand your mind.</span></h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            Rebuild your reading habit, strengthen your focus and reconnect with the pleasure of reading, one page at a time.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <JoinLink placement="hero" className="min-h-13 px-7">Join the Reading Rebellion</JoinLink>
            <ButtonLink href="#how-it-works" variant="outline" className="min-h-13 px-7">See How It Works</ButtonLink>
          </div>
          <p className="mt-5 text-muted">Free to join. Just 10 pages a day.</p>
        </div>
        <div className="relative pb-28 sm:pb-20 lg:pb-16">
          <Image src={reader} alt="Someone sitting on the floor in warm sunlight, holding an open paperback" preload placeholder="blur" sizes="(min-width: 1024px) 36rem, 100vw" className="aspect-[4/5] max-h-[38rem] w-full rounded-sm object-cover sm:aspect-[4/3] lg:aspect-[4/5]" />
          <HeroPreview className="absolute inset-x-4 bottom-0 sm:inset-x-auto sm:left-8 sm:w-88 lg:-left-14" />
        </div>
      </section>

      <section id="about" className="border-t border-line bg-white">
        <div className="wrap grid gap-x-20 gap-y-12 py-20 lg:grid-cols-[1.1fr_1fr] lg:py-28">
          <div>
            <h2 className="text-4xl sm:text-5xl">This is not another book club.</h2>
            <div className="mt-8 max-w-xl space-y-5 text-lg leading-relaxed">
              <p>There is no assigned title, no meeting to prepare for and no opinion to defend. BookBully is about something that comes before all of that: sitting down with a book and staying there.</p>
              <p>So we do not ask what you read. We ask whether you read, how many pages, and whether your phone pulled you away. Those three answers, given honestly each day, are how a habit becomes visible.</p>
              <p>Fiction, nonfiction, poetry, comics. If it is printed and it holds your attention, it counts.</p>
            </div>
          </div>
          <Image src={stack} alt="Four worn hardback books stacked on a dark wooden table" placeholder="blur" sizes="(min-width: 1024px) 32rem, 100vw" className="h-full max-h-[32rem] w-full rounded-sm object-cover" />
        </div>
      </section>

      <section id="how-it-works" className="border-t border-line">
        <div className="wrap py-20 lg:py-28">
          <h2 className="max-w-2xl text-4xl sm:text-5xl">Three small steps, every day</h2>
          <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-12">
            {steps.map((s) => (
              <li key={s.n} className="border-t-2 border-olive pt-6">
                <span className="figure text-lg text-olive">{s.n}.</span>
                <h3 className="mt-2 text-3xl">{s.title}</h3>
                <p className="mt-3 max-w-xs text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-line bg-beige">
        <div className="wrap py-20 lg:py-28">
          <div className="mb-12 grid gap-6 lg:grid-cols-2 lg:gap-20">
            <h2 className="text-4xl sm:text-5xl">Small daily actions. Meaningful progress.</h2>
            <p className="max-w-lg self-end text-lg text-muted">Your dashboard shows the days you read, the days you missed and how often you read without reaching for your phone. Nobody else can see it.</p>
          </div>
          <DashboardPreview />
        </div>
      </section>

      <section id="community" className="on-dark bg-olive text-white">
        <div className="wrap grid items-center gap-x-20 gap-y-12 py-20 lg:grid-cols-2 lg:py-28">
          <div>
            <h2 className="text-4xl sm:text-5xl">Your reading habit. Our collective progress.</h2>
            <div className="mt-7 max-w-lg space-y-5 text-lg leading-relaxed text-olive-tint">
              <p>Every page you record moves a shared goal forward. You see how many readers are taking part and how far the group has come.</p>
              <p>You never see who they are, and they never see you. No profiles, no messages, no rankings. Just the knowledge that others are keeping the same promise.</p>
            </div>
          </div>
          <CommunityPreview />
        </div>
      </section>

      <section className="wrap grid items-center gap-x-16 gap-y-10 py-20 lg:grid-cols-[1fr_1.1fr] lg:py-28">
        <Image src={openBook} alt="An open book on white linen beside a cup of coffee and a pair of glasses" placeholder="blur" sizes="(min-width: 1024px) 32rem, 100vw" className="aspect-[4/3] w-full rounded-sm object-cover" />
        <div>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl">Your next chapter starts with 10 pages.</h2>
          <p className="mt-6 text-lg text-muted">7 days. 70 pages. One commitment to yourself, together.</p>
          <JoinLink placement="closing" className="mt-8 min-h-13 px-8">Join for Free</JoinLink>
        </div>
      </section>

      <section aria-labelledby="newsletter" className="border-t border-line bg-white">
        <div className="wrap grid gap-x-20 gap-y-8 py-16 lg:grid-cols-2 lg:py-20">
          <div>
            <h2 id="newsletter" className="text-3xl sm:text-4xl">Stay in the Loop</h2>
            <p className="mt-4 max-w-md text-muted">Receive thoughtful updates, reading challenges and insights from BookBully.</p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
