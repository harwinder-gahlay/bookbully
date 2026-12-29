import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getNewsletterReport, subscribe } from "@/services/newsletter";

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("Beehiiv", () => {
  const configure = () => { vi.stubEnv("BEEHIIV_API_KEY", "key"); vi.stubEnv("BEEHIIV_PUBLICATION_ID", "pub_1"); };

  it("does nothing without credentials", async () => {
    vi.stubEnv("BEEHIIV_API_KEY", "");
    expect(await subscribe("a@b.co")).toBe("unconfigured");
    expect(await getNewsletterReport()).toEqual({ status: "unconfigured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("sends the address to the right publication", async () => {
    configure();
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    expect(await subscribe("a@b.co")).toBe("subscribed");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.beehiiv.com/v2/publications/pub_1/subscriptions");
    expect(init.headers.Authorization).toBe("Bearer key");
    expect(JSON.parse(init.body)).toMatchObject({ email: "a@b.co", reactivate_existing: true });
  });
  it("treats duplicates as success and separates other failures", async () => {
    configure();
    for (const [status, outcome] of [[409, "subscribed"], [400, "rejected"], [500, "failed"], [429, "failed"]] as const) {
      fetchMock.mockResolvedValueOnce(new Response("{}", { status }));
      expect(await subscribe("a@b.co")).toBe(outcome);
    }
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect(await subscribe("a@b.co")).toBe("failed");
  });
  it("reports subscribers only when Beehiiv returns a number", async () => {
    configure();
    fetchMock.mockResolvedValueOnce(Response.json({ data: { stats: { active_subscriptions: 42 } } }));
    expect(await getNewsletterReport()).toEqual({ status: "ok", subscribers: 42 });
    fetchMock.mockResolvedValueOnce(Response.json({ data: {} }));
    expect(await getNewsletterReport()).toEqual({ status: "error" });
  });
});

describe("GA4 reporting", () => {
  it("is unavailable without credentials and never invents a number", async () => {
    const { getTraffic } = await import("@/lib/analytics/ga4-report");
    expect(await getTraffic("2026-01-01", "2026-01-07")).toEqual({ status: "unconfigured" });
  });
  it("signs a request and reads the totals", async () => {
    const { generateKeyPairSync } = await import("node:crypto");
    const key = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" }) as string;
    vi.stubEnv("GA4_PROPERTY_ID", "123"); vi.stubEnv("GA4_CLIENT_EMAIL", "svc@example.test"); vi.stubEnv("GA4_PRIVATE_KEY", key.replaceAll("\n", "\\n"));
    fetchMock
      .mockResolvedValueOnce(Response.json({ access_token: "t", expires_in: 3600 }))
      .mockResolvedValueOnce(Response.json({ reports: [{ rows: [{ metricValues: [{ value: "90" }, { value: "120" }] }] }, { rows: [{ dimensionValues: [{ value: "Direct" }], metricValues: [{ value: "60" }, { value: "80" }] }] }] }));
    const { getTraffic } = await import("@/lib/analytics/ga4-report");
    expect(await getTraffic("2026-01-01", "2026-01-07")).toEqual({ status: "ok", visitors: 90, sessions: 120, channels: [{ name: "Direct", visitors: 60 }] });
    fetchMock.mockResolvedValueOnce(new Response("", { status: 403 }));
    expect(await getTraffic("2026-01-01", "2026-01-07")).toEqual({ status: "error" });
  });
});

describe("analytics events", () => {
  const load = async (consent: string | null, path = "/check-in") => {
    vi.stubEnv("NEXT_PUBLIC_GTM_ID", "GTM-TEST");
    const win = { location: { origin: "https://site.test", pathname: path }, dataLayer: undefined as unknown[] | undefined };
    vi.stubGlobal("window", win);
    vi.stubGlobal("localStorage", { getItem: () => consent });
    return { win, ...(await import("@/lib/analytics/events")) };
  };
  it("sends nothing without consent", async () => {
    for (const consent of [null, "denied"]) {
      const { win, track } = await load(consent);
      track("check_in_completed");
      expect(win.dataLayer).toBeUndefined();
    }
  });
  it("sends only the event name and a clean address", async () => {
    const { win, track } = await load("granted");
    track("check_in_completed");
    expect(win.dataLayer).toEqual([{ event: "check_in_completed", page_path: "/check-in", page_location: "https://site.test/check-in", page_referrer: "" }]);
  });
  it("never reports founder pages, member ids or query strings", async () => {
    const { win, track, reportablePath } = await load("granted", "/admin/members/123");
    track("login_completed");
    expect(win.dataLayer).toBeUndefined();
    expect(reportablePath("/login?next=/x&email=a")).toBe("/login");
    expect(reportablePath("/auth/confirm")).toBeNull();
  });
});
