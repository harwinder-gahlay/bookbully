import { readFile } from "node:fs/promises";
import { addDays, todayIn } from "@/lib/calculations/dates";
import { expect, openSecondBrowser, service, signIn, test } from "./fixtures";

test.describe.configure({ mode: "serial" });
const today = todayIn("America/New_York");

test("the founder can create, activate, edit and archive a goal that members see", async ({ page, browser, makeMember }) => {
  const parked = (await service.from("community_goals").update({ status: "archived" }).eq("status", "active").select("id").throwOnError()).data!;
  const [admin, member] = [await makeMember({ admin: true }), await makeMember()];
  await service.from("reading_check_ins").insert({ user_id: member.id, reading_date: today, pages_read: 30, phone_distracted: false }).throwOnError();
  const title = `Goal ${Date.now()}`;
  try {
    await signIn(page, admin.email);
    await page.getByRole("link", { name: "Founder portal" }).click();
    await page.getByRole("link", { name: "Community Goals" }).click();
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Target pages").fill("0");
    await page.getByRole("button", { name: "Create draft" }).click();
    await expect(page.getByText("Enter between 1 and 100,000,000.")).toBeVisible();
    await page.getByLabel("Target pages").fill("1000");
    await page.getByLabel("Weekly focus").fill("Leave the phone in another room.");
    await page.getByRole("button", { name: "Create draft" }).click();
    const item = page.getByRole("listitem").filter({ hasText: title });
    await expect(item.getByText("Draft", { exact: true })).toBeVisible();
    await item.getByRole("button", { name: "Activate" }).click();
    await expect(item.getByText("Running", { exact: true })).toBeVisible();

    const reader = await openSecondBrowser(browser);
    await signIn(reader, member.email);
    await expect(reader.getByText("Leave the phone in another room.")).toBeVisible();
    await reader.getByRole("link", { name: "Community", exact: true }).click();
    await expect(reader.getByRole("heading", { name: title })).toBeVisible();
    await expect(reader.getByText("of 1,000 pages, together")).toBeVisible();
    await expect(reader.locator("dl > div", { hasText: "Your contribution" }).locator("dd").first()).toHaveText("30");

    // A second goal on the same dates cannot run at the same time.
    await page.getByLabel("Title").fill(`${title} clash`);
    await page.getByLabel("Target pages").fill("5");
    await page.getByRole("button", { name: "Create draft" }).click();
    await page.getByRole("button", { name: `Activate ${title} clash` }).click();
    await expect(page.getByText("Those dates overlap another active goal.")).toBeVisible();

    await page.getByRole("button", { name: `Edit ${title}`, exact: true }).click();
    const editing = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Edit goal" }) });
    await editing.getByLabel("Target pages").fill("2000");
    await editing.getByRole("button", { name: "Save goal" }).click();
    await expect(page.getByText(/of 2,000 pages/)).toBeVisible();
    await page.getByRole("button", { name: `Archive ${title}`, exact: true }).click();
    await page.getByRole("button", { name: "Archive goal", exact: true }).click();
    await expect(page.getByRole("listitem").filter({ hasText: /of 2,000 pages/ }).getByText("Archived", { exact: true })).toBeVisible();
    await reader.reload();
    await expect(reader.getByRole("heading", { name: "The next goal is on its way" })).toBeVisible();
  } finally {
    await service.from("community_goals").delete().like("title", `${title}%`);
    if (parked.length) await service.from("community_goals").update({ status: "active" }).in("id", parked.map((g) => g.id));
  }
});

test("figures, filters, member details and CSV files agree with the records", async ({ page, makeMember }) => {
  const [admin, member] = [await makeMember({ admin: true }), await makeMember({ joinedDaysAgo: 20 })];
  await service.from("profiles").update({ full_name: "=SUM(A1) Mallory" }).eq("id", member.id).throwOnError();
  await service.from("reading_check_ins").insert([
    { user_id: member.id, reading_date: addDays(today, -1), pages_read: 12, phone_distracted: false, reflection: "secret reflection", book_name: "secret book" },
    { user_id: member.id, reading_date: addDays(today, -2), pages_read: 15, phone_distracted: true },
  ]).throwOnError();
  await signIn(page, admin.email);

  await page.goto("/admin");
  await expect(page.getByText("Unavailable")).toHaveCount(3); // Nothing external is connected, and nothing is invented.
  await page.getByRole("link", { name: "Last 90 days" }).click();
  await expect(page).toHaveURL(/range=90/);
  await page.getByLabel("From").fill(addDays(today, -2));
  await page.getByLabel("To", { exact: true }).fill(addDays(today, -3));
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("The start date must come before the end date.")).toBeVisible();

  await page.goto("/admin/analytics?range=30");
  for (const name of ["Member registrations", "Daily active readers", "Collective pages read", "Daily goal completion", "Distraction-free reading", "Member acquisition funnel", "Weekly community engagement", "Member retention"]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }

  await page.goto("/admin/members");
  await page.getByLabel("Search by name or email").fill(member.email);
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("1 member", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "=SUM(A1) Mallory" }).first().click();
  await expect(page.getByRole("definition").filter({ hasText: /^27$/ })).toBeVisible();
  await expect(page.getByText("secret")).toHaveCount(0);

  await page.goto(`/admin/reports?range=custom&from=${addDays(today, -30)}&to=${today}`);
  const csv = async (name: string) => {
    const waiting = page.waitForEvent("download");
    await page.getByRole("link", { name: `Download ${name} as CSV` }).click();
    return readFile(await (await waiting).path(), "utf8");
  };
  const members = await csv("Members");
  expect(members).toContain(`,'=SUM(A1) Mallory,${member.email},`);
  const reading = await csv("Reading activity");
  expect(reading).toContain(`${member.id},${addDays(today, -1)},12,false,true`);
  expect(reading + members).not.toContain("secret");
  for (const [name, header] of [["Community progress", "goal,status"], ["Engagement", "metric,period,value"], ["Focus quality", "date,reading_sessions"]]) expect(await csv(name)).toContain(header);
});

test("optional modules work once switched on", async ({ page, browser, makeMember }) => {
  const flags = ["feature_books", "feature_learning", "feature_vocabulary", "feature_challenges"];
  const [admin, member] = [await makeMember({ admin: true }), await makeMember()];
  const title = `Challenge ${Date.now()}`;
  try {
    await signIn(page, admin.email);
    await page.goto("/admin/settings");
    for (const name of ["My Books", "Things Learned", "New words", "Weekly challenges and moderation"]) {
      const toggle = page.getByRole("switch", { name });
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-checked", "true");
    }
    await page.getByRole("link", { name: "Weekly Challenges" }).click();
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Description").fill("Read outside for ten minutes.");
    await page.getByRole("button", { name: "Create draft" }).click();
    await page.getByRole("button", { name: `Publish ${title}` }).click();
    await expect(page.getByRole("button", { name: `Unpublish ${title}` })).toBeVisible();

    const reader = await openSecondBrowser(browser);
    await signIn(reader, member.email);
    await reader.getByRole("link", { name: "My Books" }).click();
    await reader.getByLabel("Book name").fill("The Test Novel");
    await reader.getByRole("button", { name: "Add book" }).click();
    await reader.getByRole("button", { name: "Mark The Test Novel as completed" }).click();
    await expect(reader.getByText(/Finished/)).toBeVisible();

    await reader.goto("/check-in");
    await reader.getByLabel("Pages read").fill("11");
    await reader.getByText("No", { exact: true }).click();
    await reader.getByLabel("What did you learn today?").fill("Silence helps.");
    await reader.getByLabel("New word learned").fill("petrichor");
    await reader.getByRole("button", { name: "Save Check-In" }).click();
    await expect(reader.getByText("11 pages logged")).toBeVisible();
    await reader.getByRole("link", { name: "Things Learned" }).click();
    await expect(reader.getByText("Silence helps.")).toHaveCount(1);
    await reader.getByLabel("Search your entries").fill("petri");
    await reader.getByRole("button", { name: "Search" }).click();
    await expect(reader.getByText("petrichor")).toBeVisible();
    await expect(reader.getByText("Silence helps.")).toHaveCount(0);

    await reader.goto("/community");
    await reader.getByLabel("Your response").fill("<img src=x onerror=alert(1)> I read under a tree.");
    await reader.getByRole("button", { name: "Send response" }).click();
    await expect(reader.getByText("Waiting for review")).toBeVisible();
    await expect(reader.getByRole("heading", { name: "From the community" })).toHaveCount(0);

    await page.goto("/admin/moderation");
    const row = page.getByRole("row").filter({ hasText: "under a tree" });
    await row.getByRole("button", { name: "Approve" }).click();
    await expect(row).toHaveCount(0);
    await reader.reload();
    await expect(reader.getByRole("heading", { name: "From the community" })).toBeVisible();
    await expect(reader.locator("main img")).toHaveCount(0);
  } finally {
    for (const key of flags) await service.from("app_settings").update({ setting_value: false }).eq("setting_key", key);
    await service.from("weekly_challenges").delete().eq("title", title);
  }
});
