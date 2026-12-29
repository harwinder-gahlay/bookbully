import { describe, expect, it } from "vitest";
import { authMessage } from "@/lib/auth-errors";
import { toCsv } from "@/lib/csv";
import { fail } from "@/lib/result";
import { safePath } from "@/lib/safe-path";
import { checkInSchema, goalSchema, newsletterSchema, registerSchema } from "@/lib/validation";

const checkIn = { date: "2026-05-01", pages: "12", distracted: "no" as const };

describe("check-in validation", () => {
  it("accepts fewer or more pages than the goal", () => {
    expect(checkInSchema.parse({ ...checkIn, pages: "3" }).pages).toBe(3);
    expect(checkInSchema.parse({ ...checkIn, pages: "240" }).pages).toBe(240);
  });
  it.each(["", "-1", "2.5", "ten", "1e3", "2001"])("rejects %j pages", (pages) => expect(checkInSchema.safeParse({ ...checkIn, pages }).success).toBe(false));
  it("needs a yes or no answer only when something was read", () => {
    expect(checkInSchema.safeParse({ ...checkIn, distracted: null }).success).toBe(false);
    expect(checkInSchema.safeParse({ ...checkIn, pages: "0", distracted: null }).success).toBe(true);
    expect(checkInSchema.safeParse({ ...checkIn, distracted: "3" }).success).toBe(false);
  });
});

describe("other forms", () => {
  it("requires newsletter consent and a real address", () => {
    expect(newsletterSchema.safeParse({ email: "a@b.co", consent: false }).success).toBe(false);
    expect(newsletterSchema.safeParse({ email: "a@b", consent: true }).success).toBe(false);
    expect(newsletterSchema.parse({ email: "  A@B.co ", consent: true }).email).toBe("a@b.co");
  });
  it("drops a role sent with registration", () => {
    const parsed = registerSchema.parse({ full_name: "A", email: "a@b.co", password: "long enough pw", agree: true, role: "admin" });
    expect(parsed).not.toHaveProperty("role");
  });
  it("rejects a goal that ends before it starts", () => {
    const goal = { title: "G", description: "", target_pages: "100", start_date: "2026-05-02", end_date: "2026-05-01", weekly_focus: "" };
    expect(goalSchema.safeParse(goal).success).toBe(false);
  });
});

describe("safe redirects", () => {
  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "javascript:alert(1)", undefined, ["/a"]])("refuses %j", (v) => expect(safePath(v, "/dashboard")).toBe("/dashboard"));
  it("keeps paths on this site", () => expect(safePath("/check-in?date=2026-01-01", "/")).toBe("/check-in?date=2026-01-01"));
});

describe("CSV", () => {
  it("neutralises formulas but leaves numbers alone", () => {
    const csv = toCsv(["name", "n"], [["=HYPERLINK(\"x\")", -5], ["+1", 1], ["@cmd", 2], ["-2+3", 3], [" =1+1", 4], ["\t=1", 5]]);
    const lines = csv.split("\r\n");
    expect(lines[1]).toBe(`"'=HYPERLINK(""x"")",-5`);
    expect(lines.slice(2, 5)).toEqual(["'+1,1", "'@cmd,2", "'-2+3,3"]);
    expect(lines[5]).toBe("' =1+1,4");
    expect(lines[6].startsWith("'\t")).toBe(true);
  });
  it("quotes commas and line breaks", () => expect(toCsv(["a"], [["x,\ny"]])).toContain('"x,\ny"'));
});

describe("error messages", () => {
  it("never shows a raw database message", () => {
    const result = fail({ code: "XX000", message: "relation secret_table" }, "test");
    expect(JSON.stringify(result)).not.toContain("secret_table");
  });
  it("does not reveal whether an address has an account", () => {
    expect(authMessage({ code: "invalid_credentials" })).toMatch(/email and password do not match/);
    expect(authMessage({ code: "email_exists" })).not.toMatch(/exist|already|account/i);
  });
});
