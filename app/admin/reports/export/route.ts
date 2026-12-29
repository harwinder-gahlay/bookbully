import type { NextRequest } from "next/server";
import { getProfile } from "@/lib/auth";
import { todayIn } from "@/lib/calculations/dates";
import { parseRange } from "@/lib/range";
import { reports } from "@/lib/reports";
import { getSettings } from "@/lib/settings";

/** Streams a CSV. The role is checked here and again by every database function it calls. */
export async function GET(request: NextRequest) {
  const profile = await getProfile();
  if (profile?.role !== "admin") return new Response("Not found", { status: 404 });

  const params = Object.fromEntries(request.nextUrl.searchParams);
  const key = params.report ?? "";
  const report = Object.hasOwn(reports, key) ? reports[key] : undefined;
  if (!report || (report.needsChallenges && !(await getSettings()).feature_challenges)) return new Response("Unknown report", { status: 404 });
  const range = parseRange(params, todayIn(profile.timezone));
  if (range.problem) return new Response(range.problem, { status: 400 });

  const rows = report.rows(range.from, range.to, (iso) => todayIn(profile.timezone, new Date(iso)));
  const encoder = new TextEncoder();
  let first = true;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      let chunk = first ? "\uFEFF" : ""; // Tells Excel the file is UTF-8.
      first = false;
      while (chunk.length < 32_768) {
        const { value, done } = await rows.next();
        if (done) {
          controller.enqueue(encoder.encode(chunk));
          return controller.close();
        }
        chunk += value;
      }
      controller.enqueue(encoder.encode(chunk));
    },
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bookbully-${key}-${range.from}-to-${range.to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
