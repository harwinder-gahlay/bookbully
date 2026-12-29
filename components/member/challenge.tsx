"use client";

import { submitResponse, withdrawResponse } from "@/app/(member)/actions";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field, Textarea } from "@/components/ui/field";
import { ResultNotice } from "@/components/ui/feedback";
import { Panel, Tag } from "@/components/ui/layout";
import { useServerForm } from "@/hooks/use-server-form";
import { track } from "@/lib/analytics/events";
import { formatDate } from "@/lib/calculations/dates";
import { responseSchema } from "@/lib/validation";
import type { ActiveChallenge } from "@/types/domain";

const statusText = { pending: "Waiting for review", approved: "Approved", rejected: "Not approved" };

function ResponseForm({ id }: { id: string }) {
  const f = useServerForm(responseSchema, { response: "" }, async ({ response }) => {
    const result = await submitResponse(id, response);
    if (result.ok) track("challenge_submission_completed");
    return result;
  });
  return (
    <form onSubmit={f.onSubmit} noValidate method="post" className="mt-6 max-w-2xl space-y-4">
      <Field label="Your response" hint="Reviewed before it appears. Your name is never shown." error={f.errors.response?.message}>{(p) => <Textarea {...p} {...f.register("response")} />}</Field>
      <ResultNotice result={f.result} />
      <Button type="submit" pending={f.pending}>Send response</Button>
    </form>
  );
}

export function ChallengeSection({ challenge }: { challenge: ActiveChallenge | null }) {
  if (!challenge) return <Panel title="Weekly challenge"><p className="text-muted">No challenge is open this week.</p></Panel>;
  const { mine } = challenge;
  return (
    <Panel title={challenge.title} note={`Weekly challenge, open until ${formatDate(challenge.end_date, "short")}`}>
      <p className="max-w-2xl whitespace-pre-line text-lg">{challenge.description}</p>
      {mine ? (
        <div className="mt-6 border-t border-line pt-5">
          <div className="flex flex-wrap items-center gap-3"><h3 className="text-lg">Your response</h3><Tag tone={mine.status === "approved" ? "good" : "neutral"}>{statusText[mine.status]}</Tag></div>
          <p className="mt-2 max-w-2xl whitespace-pre-line break-words">{mine.response}</p>
          <ConfirmButton className="-ml-3 mt-1" label="Withdraw" title="Withdraw your response?" body="It will be deleted, and you can send a new one while the challenge is open." confirm="Withdraw" action={withdrawResponse.bind(null, mine.id)} />
        </div>
      ) : <ResponseForm key={challenge.id} id={challenge.id} />}
      {challenge.approved.length > 0 && (
        <div className="mt-8 border-t border-line pt-5">
          <h3 className="text-lg">From the community</h3>
          <ul className="mt-2">{challenge.approved.map((text, i) => <li key={i} className="max-w-2xl whitespace-pre-line break-words border-b border-line py-4 last:border-0">{text}</li>)}</ul>
        </div>
      )}
    </Panel>
  );
}
