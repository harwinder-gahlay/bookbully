/**
 * Fills a LOCAL Supabase with invented demo members. Run with: npm run db:demo
 * It refuses to touch anything that is not on this machine.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!["localhost", "127.0.0.1"].includes(URL.canParse(url) ? new URL(url).hostname : "")) {
  console.error("Demo data can only be loaded into a local Supabase. Nothing was changed.");
  process.exit(1);
}
const db = createClient(url, secret, { auth: { persistSession: false } });
const PASSWORD = "demo-reading-10";
const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

// A small fixed-seed generator, so every run produces the same demo.
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const names = ["Demo Founder", "Demo Reader", "Ada Sample", "Ben Sample", "Chloe Sample", "Dev Sample", "Elif Sample", "Femi Sample", "Grace Sample", "Hugo Sample", "Ines Sample", "Jonas Sample", "Kemi Sample", "Leo Sample", "Mina Sample", "Noor Sample", "Omar Sample", "Petra Sample", "Quinn Sample", "Rosa Sample", "Sami Sample", "Tess Sample", "Uma Sample", "Viktor Sample"];
const existing = must(await db.auth.admin.listUsers({ perPage: 1000 })).users;

for (const [i, name] of names.entries()) {
  const email = `${name.toLowerCase().replace(" ", ".")}@demo.bookbully.test`;
  const old = existing.find((u) => u.email === email);
  if (old) must(await db.auth.admin.deleteUser(old.id));
  const { user } = must(await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: i % 11 !== 10, user_metadata: { full_name: name, timezone: "UTC" } }));
  const age = i < 2 ? 75 : Math.floor(4 + random() * 80);
  must(await db.from("profiles").update({ role: i === 0 ? "admin" : "member", created_at: `${day(-age)}T09:00:00Z`, onboarded_at: i % 11 === 10 ? null : `${day(-age)}T09:05:00Z` }).eq("id", user.id));
  if (i % 11 === 10) continue;
  const habit = i === 1 ? 0.92 : 0.25 + random() * 0.7;
  const stopped = i > 1 && random() < 0.25 ? Math.floor(random() * age) : 0;
  const rows = [];
  for (let d = age; d >= Math.max(stopped, i === 1 ? 1 : 0); d--) {
    if (random() > habit) continue;
    const pages = random() < 0.04 ? 0 : Math.round(5 + random() * random() * 34);
    rows.push({ user_id: user.id, reading_date: day(-d), pages_read: pages, phone_distracted: pages ? random() > 0.45 + (age - d) / 200 : null, reflection: i === 1 && d % 6 === 0 && pages ? "Demo note: slowing down on one paragraph beat rushing through ten." : null });
  }
  if (rows.length) must(await db.from("reading_check_ins").insert(rows));
}

must(await db.from("community_goals").delete().like("title", "Demo:%"));
must(await db.from("community_goals").insert([
  { title: "Demo: A thousand quiet pages", target_pages: 2000, start_date: day(-3), end_date: day(3), status: "active", weekly_focus: "Read the first ten pages before you open your phone.", description: "Sample goal for the demo environment." },
  { title: "Demo: The opening chapter", target_pages: 1200, start_date: day(-20), end_date: day(-14), status: "archived", weekly_focus: "Keep one book where you usually keep your phone." },
]));
console.log(`Demo data loaded. Sign in as demo.founder@demo.bookbully.test or demo.reader@demo.bookbully.test with "${PASSWORD}".`);
