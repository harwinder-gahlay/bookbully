import { defineConfig, devices } from "@playwright/test";

/**
 * Runs against a production build and the local Supabase (`npm run db:start`).
 * The Tag Manager ID is a dummy, and every request to Google is blocked in the tests.
 */
export default defineConfig({
  testDir: "tests/e2e",
  workers: 2,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure", timezoneId: "America/New_York", locale: "en-US",
    // Set PW_CHROMIUM to use a browser that is already installed.
    launchOptions: { executablePath: process.env.PW_CHROMIUM || undefined } },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /responsive/ },
    { name: "responsive", use: { ...devices["Desktop Chrome"] }, testMatch: /responsive/ },
  ],
  webServer: {
    command: "npm run build && npm run start",
    url: "http://localhost:3000",
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    env: { NEXT_PUBLIC_GTM_ID: "GTM-E2ETEST" },
  },
});
