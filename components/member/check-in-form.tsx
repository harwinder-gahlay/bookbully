"use client";

import { useRouter } from "next/navigation";
import { useWatch } from "react-hook-form";
import { saveCheckIn } from "@/app/(member)/actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Notice, ResultNotice } from "@/components/ui/feedback";
import { PagesMark } from "@/components/ui/pages-mark";
import { useServerForm } from "@/hooks/use-server-form";
import { track } from "@/lib/analytics/events";
import { cn } from "@/lib/cn";
import { checkInSchema, type CheckInInput } from "@/lib/validation";

type Props = {
  date: string; today: string; earliest: string; goal: number;
  /** Why this day cannot be saved, when it cannot. */
  closed: string | null;
  /** Older entries keep their figures. Their notes stay editable. */
  locked: boolean;
  existing: { pages: number; distracted: boolean | null; book: string; reflection: string; word: string } | null;
  show: { book: boolean; word: boolean };
};

export function CheckInForm({ date, today, earliest, goal, closed, locked, existing, show }: Props) {
  const router = useRouter();
  const f = useServerForm<CheckInInput>(
    checkInSchema,
    {
      date,
      pages: existing ? String(existing.pages) : "",
      distracted: existing?.distracted == null ? null : existing.distracted ? "yes" : "no",
      book: existing?.book ?? "", reflection: existing?.reflection ?? "", word: existing?.word ?? "",
    },
    async (values) => {
      const result = await saveCheckIn(values);
      if (result.ok) track("check_in_completed");
      return result;
    },
  );
  const typed = useWatch({ control: f.control, name: "pages" });
  const pages = /^\d+$/.test(typed.trim()) ? Number(typed) : 0;
  const readNothing = typed.trim() !== "" && pages === 0;

  return (
    <form onSubmit={f.onSubmit} noValidate method="post" className="space-y-7">
      <Field label="Date" hint={date === today ? "Today, in your time zone." : undefined} className="max-w-60">
        {(p) => (
          <Input type="date" min={locked ? undefined : earliest} max={today} defaultValue={date} {...p}
            onChange={(e) => { if (e.target.value && e.target.validity.valid) router.push(`/check-in?date=${e.target.value}`); }} />
        )}
      </Field>

      {closed ? <Notice>{closed}</Notice> : (
        <>
          {locked && <Notice>You recorded {typed} {pages === 1 ? "page" : "pages"} on this day. The figures are now closed, and you can still edit your notes.</Notice>}
          {!locked && <div>
            <Field label="Pages read" error={f.errors.pages?.message} hint={`Your daily target is ${goal}. Fewer or more is fine too.`}>
              {(p) => <Input inputMode="numeric" autoComplete="off" className="figure max-w-40 py-2 text-4xl" {...p} {...f.register("pages")} />}
            </Field>
            <PagesMark pages={pages} goal={goal} className="mt-4 h-12 max-w-md" />
          </div>}

          {!locked && !readNothing && (
            <fieldset aria-describedby={f.errors.distracted ? "distracted-error" : undefined}>
              <legend className="text-sm font-medium">Were you distracted by your phone?</legend>
              <div className="mt-2 grid max-w-md grid-cols-2 gap-3">
                {(["yes", "no"] as const).map((value) => (
                  <label key={value} className={cn("flex min-h-13 cursor-pointer items-center justify-center gap-2.5 rounded-sm border border-line-strong bg-white px-4 transition-colors has-checked:border-olive has-checked:bg-olive-tint has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-olive", f.errors.distracted && "border-danger")}>
                    <input type="radio" value={value} className="size-4 accent-olive" {...f.register("distracted")} />
                    {value === "yes" ? "Yes" : "No"}
                  </label>
                ))}
              </div>
              {f.errors.distracted && <p id="distracted-error" className="mt-1.5 text-sm text-danger">Choose yes or no.</p>}
            </fieldset>
          )}

          {show.book && <Field label="Book name" optional error={f.errors.book?.message}>{(p) => <Input {...p} {...f.register("book")} />}</Field>}
          <Field label="What did you learn today?" optional hint="Private to you." error={f.errors.reflection?.message}>{(p) => <Textarea {...p} {...f.register("reflection")} />}</Field>
          {show.word && <Field label="New word learned" optional error={f.errors.word?.message}>{(p) => <Input {...p} {...f.register("word")} />}</Field>}

          <ResultNotice result={f.result} />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" pending={f.pending} className="w-full sm:w-auto">Save Check-In</Button>
            {f.result?.ok && <ButtonLink href="/dashboard" variant="quiet">Go to your overview</ButtonLink>}
          </div>
        </>
      )}
    </form>
  );
}
