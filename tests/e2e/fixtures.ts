import { test as base, expect, type Browser, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { anon, mailUrl, PASSWORD, service } from "../db/helpers";

type Member = { id: string; email: string; name: string };
type Options = { admin?: boolean; onboarded?: boolean; joinedDaysAgo?: number };

export const test = base.extend<{ makeMember: (o?: Options) => Promise<Member> }>({
  page: async ({ page }, provide) => {
    await page.route(/google(tagmanager|-analytics)\.com/, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
    await page.addInitScript(() => { if (!sessionStorage.getItem("ask-consent")) localStorage.setItem("bb-analytics-consent", "denied"); });
    await provide(page);
  },
  makeMember: async ({}, provide) => {
    const ids: string[] = [];
    await provide(async ({ admin, onboarded = true, joinedDaysAgo = 0 } = {}) => {
      const email = `${randomUUID()}@test.bookbully.test`;
      const name = admin ? "Fern Founder" : "Robin Reader";
      const { data, error } = await service.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: name, timezone: "America/New_York" } });
      if (error) throw error;
      ids.push(data.user.id);
      const joined = new Date(Date.now() - joinedDaysAgo * 86_400_000).toISOString();
      await service.from("profiles").update({ role: admin ? "admin" : "member", created_at: joined, onboarded_at: onboarded ? joined : null }).eq("id", data.user.id).throwOnError();
      return { id: data.user.id, email, name };
    });
    for (const id of ids) await service.auth.admin.deleteUser(id);
  },
});
export { expect, PASSWORD, service, anon };

/** A second person in their own browser, who has already declined analytics. */
export async function openSecondBrowser(browser: Browser) {
  const context = await browser.newContext();
  await context.addInitScript(() => localStorage.setItem("bb-analytics-consent", "denied"));
  return context.newPage();
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/(dashboard|onboarding)/);
}

/** Waits for an email in the local test inbox and returns the first link to our site. */
export async function emailLink(to: string, subject: RegExp): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const found = await (await fetch(`${mailUrl}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)).json();
    const match = found.messages?.find((m: { Subject: string }) => subject.test(m.Subject));
    if (match) {
      const mail = await (await fetch(`${mailUrl}/api/v1/message/${match.ID}`)).json();
      return mail.HTML.match(/href="([^"]*\/auth\/confirm[^"]*)"/)[1].replaceAll("&amp;", "&");
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No email for ${to}`);
}
