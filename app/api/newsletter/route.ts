import { NextResponse, type NextRequest } from "next/server";
import { underLimit } from "@/lib/rate-limit";
import { newsletterSchema } from "@/lib/validation";
import { subscribe } from "@/services/newsletter";

const reply = (status: number, error?: string) => NextResponse.json(error ? { ok: false, error } : { ok: true }, { status });

export async function POST(request: NextRequest) {
  // Server actions check the origin themselves. A route handler has to do it here.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return reply(403, "This request was not allowed.");

  const parsed = newsletterSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply(400, parsed.error.issues[0]?.message ?? "Check the form and try again.");
  if (parsed.data.website) return reply(200); // A bot filled the hidden field. Let it think it worked.

  // Netlify sets this header itself, so a visitor cannot forge it there.
  const ip = request.headers.get("x-nf-client-connection-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  if (!(await underLimit("newsletter", ip.trim(), 5, 600))) return reply(429, "Too many attempts. Please wait a few minutes and try again.");

  switch (await subscribe(parsed.data.email)) {
    case "subscribed": return reply(200);
    case "unconfigured": return reply(503, "Newsletter sign-ups are not open yet. Please check back soon.");
    case "rejected": return reply(400, "That email address was not accepted. Check it and try again.");
    default: return reply(502, "We could not subscribe you just now. Please try again in a moment.");
  }
}
