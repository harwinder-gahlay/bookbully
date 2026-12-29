import { randomUUID } from "node:crypto";
import { emailLink, expect, PASSWORD, service, signIn, test } from "./fixtures";

test("a visitor can register, confirm by email, finish the welcome and log out", async ({ page }) => {
  const email = `${randomUUID()}@test.bookbully.test`;
  await page.goto("/");
  await page.getByRole("link", { name: "Join the Reading Rebellion" }).click();
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await expect(page.getByText("Please accept the terms to join.")).toBeVisible();

  await page.getByLabel("Your name").fill("Nia New");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();

  const link = await emailLink(email, /Confirm your email/);
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Welcome, Nia." })).toBeVisible();
  await expect(page.getByLabel("Your time zone")).toHaveValue("America/New_York");
  await page.goto("/dashboard"); // The welcome cannot be skipped by address.
  await expect(page).toHaveURL(/onboarding/);
  await page.getByLabel("Your time zone").selectOption("Europe/Lisbon");
  await page.getByRole("button", { name: /I'm in/ }).click();
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Nia");

  await page.reload(); // The session persists.
  await expect(page).toHaveURL(/dashboard/);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: /Reclaim your attention/ })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login\?next=%2Fdashboard/);

  await page.goto(link); // A used link explains itself.
  await expect(page.getByText("That link has expired or was already used.")).toBeVisible();

  const { data } = await service.auth.admin.listUsers({ perPage: 1000 });
  await service.auth.admin.deleteUser(data.users.find((u) => u.email === email)!.id);
});

test("a member can reset a forgotten password", async ({ page, makeMember }) => {
  const member = await makeMember();
  await page.goto("/reset-password");
  await expect(page).toHaveURL(/forgot-password/);
  await page.getByLabel("Email address").fill(member.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("a reset link is on its way")).toBeVisible();
  await page.goto(await emailLink(member.email, /Reset your/));
  await page.getByLabel("New password", { exact: true }).fill("a brand new password");
  await page.getByLabel("Repeat new password").fill("a different password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("The passwords do not match.")).toBeVisible();
  await page.getByLabel("Repeat new password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.context().clearCookies();
  await signIn(page, member.email, "a brand new password");
});

test("sign-in failures are explained and return paths stay on the site", async ({ page, makeMember }) => {
  const member = await makeMember();
  await page.goto("/login?next=https://evil.example");
  await page.getByLabel("Email address").fill(member.email);
  await page.getByLabel("Password").fill("wrong password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That email and password do not match.")).toBeVisible();

  await page.route("**/auth/v1/token**", (r) => r.abort());
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Check your connection and try again.")).toBeVisible();
  await page.unroute("**/auth/v1/token**");

  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("http://localhost:3000/dashboard");
});

test("members cannot reach the founder portal or its exports", async ({ page, makeMember }) => {
  const member = await makeMember();
  for (const path of ["/admin", "/admin/members", "/check-in", "/community", "/account"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/login/);
  }
  expect((await page.request.get("/admin/reports/export?report=members", { maxRedirects: 0 })).status()).toBe(307);
  await signIn(page, member.email);
  for (const path of ["/admin", "/admin/analytics", "/admin/members", "/admin/goals", "/admin/reports", "/admin/settings", `/admin/members/${member.id}`]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "This page is missing." })).toBeVisible();
  }
  const res = await page.request.get("/admin/reports/export?report=members");
  expect(res.status()).toBe(404);
  expect(await res.text()).not.toContain("@");
});

test("a member can update their details, password and email, then delete the account", async ({ page, makeMember }) => {
  const member = await makeMember();
  await signIn(page, member.email);
  await page.goto("/account");
  await page.getByLabel("Full name").fill("Robin Renamed");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByText("Your details are saved.")).toBeVisible();
  await expect(page.getByRole("complementary").getByText("Robin Renamed")).toBeVisible();

  await page.getByLabel("Current password").fill("not the password");
  await page.getByLabel("New password", { exact: true }).fill("another long password");
  await page.getByLabel("Repeat new password").fill("another long password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("That is not your current password.")).toBeVisible();
  await page.getByLabel("Current password").fill(PASSWORD);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed.")).toBeVisible();

  const next = `${randomUUID()}@test.bookbully.test`;
  await page.getByLabel("New email address").fill(next);
  await page.getByRole("button", { name: "Change email" }).click();
  await expect(page.getByText("Almost done.")).toBeVisible();
  await page.goto(await emailLink(member.email, /new email/));
  await page.goto(await emailLink(next, /new email/));
  await expect(page.getByRole("main").getByText(next)).toBeVisible();

  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByLabel("Your password").fill("another long password");
  await page.getByLabel("Type DELETE to confirm").fill("delete");
  await page.getByRole("button", { name: "Delete forever" }).click();
  await expect(page.getByText("Type DELETE in capitals.")).toBeVisible();
  await page.getByLabel("Type DELETE to confirm").fill("DELETE");
  await page.getByRole("button", { name: "Delete forever" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");
  expect((await service.from("profiles").select("id").eq("id", member.id)).data).toEqual([]);
});
