"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, type DefaultValues, type FieldValues } from "react-hook-form";
import type { z } from "zod";
import type { Result } from "@/lib/result";

/**
 * React Hook Form with a Zod schema, for forms that call a server action. The
 * server validates the same schema again, so the raw input is what gets sent.
 */
export function useServerForm<Input extends FieldValues>(
  schema: z.ZodType<unknown, Input>,
  defaultValues: DefaultValues<Input>,
  submit: (values: Input, reset: () => void) => Promise<Result>,
) {
  const [result, setResult] = useState<Result | null>(null);
  const form = useForm<Input>({
    resolver: zodResolver(schema as z.ZodType<Input, Input>, undefined, { raw: true }),
    defaultValues,
  });
  const onSubmit = form.handleSubmit(async (values) => {
    setResult(null);
    try {
      setResult(await submit(values, () => form.reset()));
    } catch (error) {
      // redirect() from a server action travels as an error and must be passed on.
      if (typeof (error as { digest?: unknown })?.digest === "string") throw error;
      setResult({ ok: false, error: "We could not reach the server. Check your connection and try again." });
    }
  });
  return { ...form, errors: form.formState.errors, pending: form.formState.isSubmitting, result, setResult, onSubmit };
}
