import { addDays, todayIn } from "@/lib/calculations/dates";
import { expect, openSecondBrowser, service, signIn, test } from "./fixtures";

const figure = (page: import("@playwright/test").Page, label: string) =>
  page.getByRole("main").locator("dl > div", { hasText: label }).first().locator("dd").first();

test("the whole loop: 25 pages, corrected to 20, seen by member, community and founder", async ({ browser, page, makeMember }) => {
  const [member, admin] = [await makeMember(), await makeMember({ admin: true })];
  await signIn(page, member.email);
  await expect(page.getByText("Not checked in")).toBeVisible();
  await expect(page.getByText("Your first reading session will appear here.")).toBeVisible();

  const founder = await openSecondBrowser(browser);
  await signIn(founder, admin.email);
  // The search box narrows the table to this member, so other tests cannot disturb the figure.
  const founderPages = async () => {
    await founder.goto(`/admin/members?q=${member.email}`);
    return founder.getByRole("table").getByRole("row").nth(1).getByRole("cell").nth(3).innerText();
  };
  expect(await founderPages()).toBe("0");

  await page.getByRole("link", { name: "Complete Today's Check-In" }).click();
  await page.getByRole("button", { name: "Save Check-In" }).click();
  await expect(page.getByText("Enter a whole number of pages, 0 or more.")).toBeVisible();
  await expect(page.getByText("Choose yes or no.")).toBeVisible();
  await page.getByRole("textbox", { name: "Pages read" }).fill("25");
  await page.getByText("No", { exact: true }).click();
  await page.getByLabel("What did you learn today?").fill("Patience.");
  await page.getByRole("button", { name: "Save Check-In" }).click();
  await expect(page.getByText("25 pages logged and the daily goal met.")).toBeVisible();

  await page.getByRole("link", { name: "Go to your overview" }).click();
  await expect(figure(page, "Total pages read")).toHaveText("25");
  await expect(figure(page, "Current streak")).toHaveText("1 day");
  await expect(figure(page, "Distraction-free")).toHaveText("100%");
  expect(await founderPages()).toBe("25");

  await page.getByRole("link", { name: "Edit Today's Check-In" }).click();
  await expect(page.getByRole("textbox", { name: "Pages read" })).toHaveValue("25");
  await expect(page.getByLabel("What did you learn today?")).toHaveValue("Patience.");
  await page.getByRole("textbox", { name: "Pages read" }).fill("20");
  await page.getByRole("button", { name: "Save Check-In" }).click();
  await expect(page.getByText("20 pages logged")).toBeVisible();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(figure(page, "Total pages read")).toHaveText("20");
  expect(await founderPages()).toBe("20");
  expect((await service.from("reading_check_ins").select("id").eq("user_id", member.id)).data).toHaveLength(1);

  await page.goto("/check-in");
  await page.getByRole("button", { name: /^Delete/ }).click();
  await page.getByRole("button", { name: "Delete check-in" }).click();
  await expect(page.getByText("Your entries from the last two weeks will be listed here.")).toBeVisible();
  expect(await founderPages()).toBe("0");
});

test("zero pages needs no distraction answer, and closed days say so", async ({ page, makeMember }) => {
  const member = await makeMember({ joinedDaysAgo: 40 });
  const today = todayIn("America/New_York");
  await service.from("reading_check_ins").insert({ user_id: member.id, reading_date: addDays(today, -35), pages_read: 8, phone_distracted: true, reflection: "Old note" }).throwOnError();
  await signIn(page, member.email);
  await page.goto("/check-in");
  await page.getByRole("textbox", { name: "Pages read" }).fill("0");
  await expect(page.getByText("Were you distracted by your phone?")).toBeHidden();
  await page.getByRole("button", { name: "Save Check-In" }).click();
  await expect(page.getByText("Tomorrow is a fresh page.")).toBeVisible();

  await page.goto(`/check-in?date=${addDays(today, -5)}`);
  await expect(page.getByText("that day is now closed")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save Check-In" })).toHaveCount(0);

  await page.goto(`/check-in?date=${addDays(today, -35)}`);
  await expect(page.getByText("You recorded 8 pages on this day.")).toBeVisible();
  await page.getByLabel("What did you learn today?").fill("Edited note");
  await page.getByRole("button", { name: "Save Check-In" }).click();
  await expect(page.getByText("8 pages logged")).toBeVisible();
});

test("a failed save keeps what was typed and says what to do", async ({ page, makeMember }) => {
  const member = await makeMember();
  await signIn(page, member.email);
  await page.goto("/check-in");
  await page.getByRole("textbox", { name: "Pages read" }).fill("14");
  await page.getByText("Yes", { exact: true }).click();
  await page.route("**/check-in", (r) => (r.request().method() === "POST" ? r.abort() : r.continue()));
  await page.getByRole("button", { name: "Save Check-In" }).click();
  await expect(page.getByText("We could not reach the server.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Pages read" })).toHaveValue("14");
  await page.unroute("**/check-in");
  await page.getByRole("button", { name: "Save Check-In" }).click();
  await expect(page.getByText("14 pages logged")).toBeVisible();
});

test("optional pages are hidden while their modules are off", async ({ page, makeMember }) => {
  const member = await makeMember();
  await signIn(page, member.email);
  await expect(page.getByRole("link", { name: "My Books" })).toHaveCount(0);
  for (const path of ["/my-books", "/learning"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "This page is missing." })).toBeVisible();
  }
});
