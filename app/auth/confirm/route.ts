import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safePath } from "@/lib/safe-path";
import { site } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["email", "signup", "recovery", "email_change"];

/** Landing point for every link we email: verification, password reset and email change. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const type = TYPES.find((t) => t === params.get("type"));
  const next = safePath(params.get("next"), type === "recovery" ? "/reset-password" : "/onboarding");
  const tokenHash = params.get("token_hash");
  const code = params.get("code");
  const supabase = await createClient();

  let ok = false;
  if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  else if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;

  const failed = type === "recovery" || next === "/reset-password" ? "/forgot-password?error=link" : "/login?error=link";
  return NextResponse.redirect(new URL(ok ? next : failed, site.url));
}
