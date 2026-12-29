import "server-only";

const API = "https://api.beehiiv.com/v2/publications";

const config = () => ({ key: process.env.BEEHIIV_API_KEY, publication: process.env.BEEHIIV_PUBLICATION_ID });

export type SubscribeOutcome = "subscribed" | "unconfigured" | "rejected" | "failed";

/**
 * Adds a reader to Beehiiv. Beehiiv treats a repeat address as an update, so a
 * duplicate succeeds quietly and the form never reveals who is already subscribed.
 */
export async function subscribe(email: string): Promise<SubscribeOutcome> {
  const { key, publication } = config();
  if (!key || !publication) return "unconfigured";
  try {
    const res = await fetch(`${API}/${encodeURIComponent(publication)}/subscriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      // Reactivation is allowed because the form requires explicit consent each time.
      body: JSON.stringify({ email, reactivate_existing: true, send_welcome_email: true, utm_source: "bookbully_website", utm_medium: "organic" }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (res.ok || res.status === 409) return "subscribed";
    console.error("[beehiiv] subscribe", res.status);
    return res.status === 400 || res.status === 422 ? "rejected" : "failed";
  } catch {
    console.error("[beehiiv] subscribe: network error");
    return "failed";
  }
}

export type NewsletterReport = { status: "unconfigured" } | { status: "error" } | { status: "ok"; subscribers: number };

export async function getNewsletterReport(): Promise<NewsletterReport> {
  const { key, publication } = config();
  if (!key || !publication) return { status: "unconfigured" };
  try {
    const res = await fetch(`${API}/${encodeURIComponent(publication)}?expand[]=stats`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 900 },
    });
    if (!res.ok) return { status: "error" };
    const json = (await res.json()) as { data?: { stats?: { active_subscriptions?: unknown } } };
    const count = Number(json.data?.stats?.active_subscriptions);
    return Number.isFinite(count) ? { status: "ok", subscribers: count } : { status: "error" };
  } catch {
    return { status: "error" };
  }
}
