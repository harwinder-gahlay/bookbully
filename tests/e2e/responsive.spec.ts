import type { Page } from "@playwright/test";
import { addDays, todayIn } from "@/lib/calculations/dates";
import { expect, service, signIn, test } from "./fixtures";

const widths = [320, 390, 768, 1024, 1440];
async function noOverflow(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(wide, `${path} at ${width}px`).toBeLessThanOrEqual(0);
  }
}

test("public pages never scroll sideways", async ({ page }) => {
  for (const path of ["/", "/login", "/register", "/forgot-password", "/privacy", "/terms"]) await noOverflow(page, path);
});

test("member and founder pages never scroll sideways", async ({ page, makeMember }) => {
  const admin = await makeMember({ admin: true, joinedDaysAgo: 30 });
  const today = todayIn("America/New_York");
  await service.from("reading_check_ins").insert([1, 2, 4].map((d) => ({ user_id: admin.id, reading_date: addDays(today, -d), pages_read: 1000 + d, phone_distracted: d === 2 }))).throwOnError();
  await signIn(page, admin.email);
  for (const path of ["/dashboard", "/check-in", "/community", "/account", "/admin", "/admin/analytics", "/admin/members", `/admin/members/${admin.id}`, "/admin/goals", "/admin/reports", "/admin/settings"]) await noOverflow(page, path);
});

test("phone navigation works by touch and keyboard", async ({ page, makeMember }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Open menu" });
  await toggle.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("navigation", { name: "Main" });
  await expect(menu.getByRole("link", { name: "Member Login" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.click();
  await menu.getByRole("link", { name: "How It Works" }).click();
  await expect(menu).toBeHidden();
  await expect(page.getByRole("heading", { name: "Check In" })).toBeInViewport();

  const member = await makeMember();
  await signIn(page, member.email);
  const tabs = page.getByRole("navigation", { name: "Main" });
  await expect(tabs.getByRole("link")).toHaveText(["Overview", "Check-In", "Community", "Account"]);
  for (const link of await tabs.getByRole("link").all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await tabs.getByRole("link", { name: "Check-In" }).click();
  await expect(tabs.getByRole("link", { name: "Check-In" })).toHaveAttribute("aria-current", "page");
});
