import "server-only";

import { createSign } from "node:crypto";

export type TrafficReport =
  | { status: "unconfigured" }
  | { status: "error" }
  | { status: "ok"; visitors: number; sessions: number; channels: { name: string; visitors: number }[] };

const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
let token: { value: string; expires: number } | null = null;

async function accessToken(email: string, key: string) {
  if (token && token.expires > Date.now() + 60_000) return token.value;
  const iat = Math.floor(Date.now() / 1000);
  const claim = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: email, scope: "https://www.googleapis.com/auth/analytics.readonly",
    aud: "https://oauth2.googleapis.com/token", iat, exp: iat + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(claim).sign(key, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${claim}.${signature}` }),
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google token request failed (${res.status})`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: json.access_token, expires: Date.now() + json.expires_in * 1000 };
  return token.value;
}

/** Website visitors from the GA4 Data API. Runs on the server only; the credentials never reach a browser. */
export async function getTraffic(from: string, to: string): Promise<TrafficReport> {
  const property = process.env.GA4_PROPERTY_ID;
  const email = process.env.GA4_CLIENT_EMAIL;
  const key = process.env.GA4_PRIVATE_KEY?.replaceAll("\\n", "\n");
  if (!property || !email || !key) return { status: "unconfigured" };
  try {
    const base = { dateRanges: [{ startDate: from, endDate: to }], metrics: [{ name: "totalUsers" }, { name: "sessions" }] };
    const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:batchRunReports`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await accessToken(email, key)}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: [base, { ...base, dimensions: [{ name: "sessionDefaultChannelGroup" }], limit: 6, orderBys: [{ metric: { metricName: "totalUsers" }, desc: true }] }],
      }),
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 900 },
    });
    if (!res.ok) throw new Error(`GA4 report failed (${res.status})`);
    type Row = { dimensionValues?: { value: string }[]; metricValues: { value: string }[] };
    const { reports } = (await res.json()) as { reports: { rows?: Row[] }[] };
    const total = reports[0]?.rows?.[0]?.metricValues;
    return {
      status: "ok",
      visitors: Number(total?.[0]?.value ?? 0),
      sessions: Number(total?.[1]?.value ?? 0),
      channels: (reports[1]?.rows ?? []).map((r) => ({ name: r.dimensionValues?.[0]?.value ?? "Other", visitors: Number(r.metricValues[0].value) })),
    };
  } catch (error) {
    console.error("[ga4]", error instanceof Error ? error.message : "unknown error");
    return { status: "error" };
  }
}
