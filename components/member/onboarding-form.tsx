"use client";

import { finishOnboarding } from "@/app/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { ResultNotice } from "@/components/ui/feedback";
import { useServerForm } from "@/hooks/use-server-form";
import { profileSchema } from "@/lib/validation";

export function OnboardingForm({ timezone, options }: { timezone: string; options: string[] }) {
  const f = useServerForm(profileSchema.pick({ timezone: true }), { timezone }, (v) => finishOnboarding(v.timezone));
  return (
    <form onSubmit={f.onSubmit} method="post" className="mt-10 max-w-md space-y-6">
      <Field label="Your time zone" hint="Your reading day starts and ends at midnight here." error={f.errors.timezone?.message}>
        {(p) => <Select {...p} {...f.register("timezone")}>{options.map((o) => <option key={o} value={o}>{o.replaceAll("_", " ")}</option>)}</Select>}
      </Field>
      <ResultNotice result={f.result} />
      <Button type="submit" pending={f.pending} className="w-full sm:w-auto">I&apos;m in. Take me to my dashboard</Button>
    </form>
  );
}
