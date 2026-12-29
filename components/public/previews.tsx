import { PagesMark } from "@/components/ui/pages-mark";
import { Progress } from "@/components/ui/feedback";
import { percent } from "@/lib/calculations/reading";
import { cn } from "@/lib/cn";

/** Sample figures for the public site. Every preview that uses them says so. */
const week = [
  { day: "Mon", pages: 12 }, { day: "Tue", pages: 18 }, { day: "Wed", pages: null }, { day: "Thu", pages: 15 },
  { day: "Fri", pages: 22 }, { day: "Sat", pages: 10 }, { day: "Sun", pages: 14 },
];
const community = { readers: 128, pages: 6420, target: 10000, mine: 91 };

const Sample = ({ dark }: { dark?: boolean }) => (
  <p className={cn("text-xs", dark ? "text-olive-tint" : "text-muted")}>Illustrative data</p>
);

export function HeroPreview({ className }: { className?: string }) {
  return (
    <figure aria-label="Example of today's reading in the member dashboard" className={cn("rounded-md border border-line bg-white p-5 shadow-lift sm:p-6", className)}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-serif text-lg">Today&apos;s reading</p>
        <Sample />
      </div>
      <p className="mt-3 flex items-baseline gap-2"><span className="figure text-4xl">7</span><span className="text-muted">of 10 pages</span></p>
      <PagesMark pages={7} goal={10} className="mt-3 h-12" />
      <dl className="mt-4 flex justify-between border-t border-line pt-3 text-sm">
        <div className="flex gap-1.5"><dt className="text-muted">Streak</dt><dd className="font-medium">4 days</dd></div>
        <div className="flex gap-1.5"><dt className="text-muted">Distraction-free</dt><dd className="font-medium">83%</dd></div>
      </dl>
    </figure>
  );
}

export function DashboardPreview() {
  const max = 25;
  return (
    <figure className="rounded-md border border-line bg-white shadow-lift" aria-label="Example member dashboard">
      <div className="flex items-baseline justify-between gap-4 border-b border-line px-5 py-4 sm:px-8">
        <p className="font-serif text-xl">Your week in pages</p>
        <Sample />
      </div>
      <div className="grid md:grid-cols-[1fr_15rem]">
        <div className="px-5 pb-6 pt-8 sm:px-8">
          <div className="relative h-52">
            <div className="absolute inset-x-0 border-t border-dashed border-ink" style={{ bottom: `${(10 / max) * 100}%` }} />
            <ul className="flex h-full items-end gap-2 sm:gap-5">
              {week.map((d) => (
                <li key={d.day} className="flex h-full flex-1 flex-col items-center justify-end">
                  <span className="sr-only">{d.day}: {d.pages === null ? "no check-in" : `${d.pages} pages`}</span>
                  {d.pages === null
                    ? <span aria-hidden className="mb-1 h-2 w-full max-w-9 border border-dashed border-line-strong" />
                    : <><span aria-hidden className="relative z-10 mb-1 bg-white px-1 text-sm">{d.pages}</span><span aria-hidden className="w-full max-w-9 rounded-t-[4px] bg-chart-1" style={{ height: `${(d.pages / max) * 100}%` }} /></>}
                </li>
              ))}
            </ul>
          </div>
          <div aria-hidden className="mt-2 flex gap-2 border-t border-line-strong pt-2 text-xs text-muted sm:gap-5">
            {week.map((d) => <span key={d.day} className="flex-1 text-center">{d.day}</span>)}
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-muted"><span aria-hidden className="w-5 border-t border-dashed border-ink" />Daily goal, 10 pages</p>
        </div>
        <dl className="grid grid-cols-2 gap-px border-t border-line bg-line md:grid-cols-1 md:border-l md:border-t-0">
          {[["Pages today", "14"], ["Reading streak", "4 days"], ["Weekly consistency", `${Math.round(percent(6, 7)!)}%`], ["Distraction-free", `${Math.round(percent(5, 6)!)}%`]].map(([label, value]) => (
            <div key={label} className="bg-white px-5 py-4 sm:px-6"><dt className="text-sm text-muted">{label}</dt><dd className="figure text-2xl">{value}</dd></div>
          ))}
        </dl>
      </div>
    </figure>
  );
}

export function CommunityPreview() {
  const pct = percent(community.pages, community.target)!;
  return (
    <figure aria-label="Example community goal" className="rounded-md bg-ivory p-6 text-ink sm:p-9">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-serif text-xl">This week&apos;s goal</p>
        <Sample />
      </div>
      <p className="mt-6 flex flex-wrap items-baseline gap-x-3"><span className="figure text-6xl">{community.pages.toLocaleString("en-US")}</span><span className="text-muted">of {community.target.toLocaleString("en-US")} pages</span></p>
      <Progress className="mt-5" value={pct} label="Example community progress" />
      <dl className="mt-7 grid grid-cols-2 gap-6 border-t border-line pt-5">
        <div><dt className="text-sm text-muted">Participating readers</dt><dd className="figure text-3xl">{community.readers}</dd></div>
        <div><dt className="text-sm text-muted">Your contribution</dt><dd className="figure text-3xl">{community.mine} pages</dd></div>
      </dl>
    </figure>
  );
}
