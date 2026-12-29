/** What every server action returns. Messages are written for the person reading them. */
export type Result = { ok: true; message?: string } | { ok: false; error: string };

type DbError = { code?: string; hint?: string | null; message?: string };

/** Turns a database error into something helpful without leaking internals. */
export function fail(error: DbError | null, context: string): Result {
  switch (error?.hint) {
    case "future_date":
      return { ok: false, error: "That day has not happened yet in your time zone." };
    case "day_closed":
      return { ok: false, error: "That day is closed, so its check-in can no longer be changed." };
    case "last_admin":
      return { ok: false, error: "You are the only administrator. Give someone else access before deleting this account." };
  }
  if (error?.code === "23P01") return { ok: false, error: "Those dates overlap another active goal. Archive that goal or choose different dates." };
  if (error?.code === "23505") return { ok: false, error: "You have already added this." };
  console.error(`[${context}]`, error?.code, error?.message);
  return { ok: false, error: "We could not save that. Check your connection and try again." };
}

export const invalid: Result = { ok: false, error: "Some of the details are not valid. Check the form and try again." };
