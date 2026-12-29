import { expect, test } from "./fixtures";

test("the newsletter form validates, reports problems and confirms", async ({ page }) => {
  await page.goto("/");
  const subscribe = page.getByRole("button", { name: "Subscribe" });
  await subscribe.click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Please confirm that you would like our emails.")).toBeVisible();
  await page.getByLabel("Email address").fill("reader@test.bookbully.test");
  await page.getByRole("checkbox").check();
  await subscribe.click(); // No Beehiiv key in tests, so the real endpoint answers honestly.
  await expect(page.getByText("Newsletter sign-ups are not open yet.")).toBeVisible();

  await page.route("**/api/newsletter", (r) => r.abort());
  await subscribe.click();
  await expect(page.getByText("We could not reach the server.")).toBeVisible();
  await page.unroute("**/api/newsletter");
  await page.route("**/api/newsletter", (r) => r.fulfill({ json: { ok: true } }));
  await subscribe.click();
  await expect(page.getByText("You are on the list.")).toBeVisible();
});

test("the newsletter endpoint refuses other sites, bad input and floods", async ({ request }) => {
  const good = { email: "reader@test.bookbully.test", consent: true };
  const headers = { origin: "http://localhost:3000", "x-forwarded-for": `test-${Date.now()}` };
  expect((await request.post("/api/newsletter", { data: good, headers: { origin: "https://evil.example" } })).status()).toBe(403);
  expect((await request.post("/api/newsletter", { data: { ...good, consent: false }, headers })).status()).toBe(400);
  const codes: number[] = [];
  for (let i = 0; i < 6; i++) codes.push((await request.post("/api/newsletter", { data: good, headers })).status());
  expect(codes).toEqual([503, 503, 503, 503, 503, 429]);
});

test("analytics waits for consent and respects the answer", async ({ page }) => {
  await page.addInitScript(() => { sessionStorage.setItem("ask-consent", "1"); if (!sessionStorage.getItem("cleared")) { localStorage.removeItem("bb-analytics-consent"); sessionStorage.setItem("cleared", "1"); } });
  const calls: string[] = [];
  page.on("request", (r) => { if (r.url().includes("googletagmanager")) calls.push(r.url()); });
  await page.goto("/?email=someone@example.test");
  const banner = page.getByRole("region", { name: "Analytics choice" });
  await expect(banner).toBeVisible();
  expect(calls).toEqual([]);
  await banner.getByRole("button", { name: "Allow" }).click();
  await expect(banner).toBeHidden();
  await expect.poll(() => calls.length).toBe(1);
  const layer = () => page.evaluate(() => JSON.stringify(window.dataLayer ?? []));
  await expect.poll(layer).toContain('"page_view"');
  expect(await layer()).not.toContain("someone@example.test");
  await page.getByRole("button", { name: "Analytics choice" }).click();
  await banner.getByRole("button", { name: "No thanks" }).click();
  const before = await layer();
  await page.getByRole("link", { name: "Privacy Policy" }).last().click();
  await expect(page.getByRole("heading", { name: "Privacy Policy" })).toBeVisible();
  expect(await layer()).toBe(before);
});

test("public pages carry metadata, private pages stay out of search", async ({ page, request }) => {
  const titles = new Set<string>();
  for (const path of ["/", "/privacy", "/terms", "/register"]) {
    await page.goto(path);
    titles.add(await page.title());
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute("content", /opengraph-image/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  }
  expect(titles.size).toBe(4);
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/privacy");
  const res = await request.get("/");
  expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
});
