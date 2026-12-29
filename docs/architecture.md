# Architecture

One Next.js application serves three areas from one Supabase database.

| Area | Code | Who |
|---|---|---|
| Public website | `app/(public)`, `app/(auth)` | Everyone |
| Member portal | `app/(member)`, `app/onboarding` | Signed-in members |
| Founder portal | `app/admin` | Profiles with the `admin` role |

## Where access is decided

1. `proxy.ts` refreshes the session and sends signed-out visitors to sign in. This is a convenience, not a safeguard.
2. Every page and server action calls `requireMember()` or `requireAdmin()` from `lib/auth.ts`.
3. The database decides last. Row level security limits members to their own rows, column grants make `role`, owner and moderation columns read-only, and every founder function checks the role itself.

| | Visitor | Member | Founder |
|---|---|---|---|
| Own check-ins, books, journal | No | Read and write | Own only |
| Other members' check-ins | No | No | Dates, pages and distraction answers through functions. Never reflections, words or book names |
| Community totals | No | Totals only | Totals only |
| Goals, challenges, settings | No | Read what is active | Manage |
| Roles | No | No | No, database owner only |

## Other safeguards

- **CSRF**: server actions check the origin, and the newsletter endpoint does the same check itself. Session cookies are SameSite=Lax.
- **Rate limits**: Supabase Auth limits sign-in, registration and reset requests per visitor, because those calls come from the browser. The newsletter form allows five tries in ten minutes per address.
- **User text** is always rendered as plain text. CSV cells that could run as formulas are neutralised.
- **Headers**: a content security policy, no framing, and strict transport security (`next.config.ts`). Inline scripts are allowed because Next.js needs them on static pages.

## Folders

`app` routes, `components` interface parts, `services` data access, `lib` rules and helpers, `hooks`, `types`, `supabase/migrations` database, `tests`.
