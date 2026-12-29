# BookBully: The Reading Rebellion

A reading habit and accountability platform. Members read 10 pages a day, check in, and move a shared goal forward anonymously. The founder runs it from a protected portal.

Built with Next.js 16, TypeScript, Tailwind CSS 4 and Supabase, and prepared for Netlify.

**On Windows, start with [docs/run-on-windows.md](docs/run-on-windows.md).**

## Run it with a local database

Needs Node.js 22 or newer and Docker.

```
npm install
npm run db:start        # prints the local address and keys
cp .env.example .env.local
npm run db:demo         # optional sample members, local only
npm run dev
```

Put the printed API URL, publishable key and secret key in `.env.local`. Emails sent locally appear at <http://localhost:54324>. The demo script prints two accounts to sign in with, a founder and a reader.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run lint`, `npm run typecheck` | Code checks |
| `npm test` | Unit tests |
| `npm run test:db` | Rules, permissions and security against the local database |
| `npm run test:e2e` | Browser tests. Run `npx playwright install chromium` once first |
| `npm run db:reset` | Rebuilds the local database from the migrations |
| `npm run db:types` | Regenerates `types/database.ts` after a migration |

## Guides

- [Run on Windows](docs/run-on-windows.md)
- [Deploy to Netlify](docs/deployment.md), including every environment variable
- [Give someone founder access](docs/founder-setup.md)
- [How the numbers are worked out](docs/calculations.md), with assumptions to confirm
- [Analytics](docs/analytics.md)
- [Architecture and permissions](docs/architecture.md)

## Applying the brand kit

Colors, corners and shadows are in one block at the top of `app/globals.css`. Fonts are in `lib/fonts.ts`, the logo is `components/ui/logo.tsx`, and the tab icon is `app/icon.svg`. The sharing image in `app/opengraph-image.tsx` and the email templates in `supabase/templates` carry their own copies of the colors.

## Known limits

- Beehiiv, Google Analytics and Tag Manager are built but untested against real accounts, because no credentials exist yet.
- The privacy policy and terms are drafts that describe how the product works. They need legal review.
- When only one or two people take part in a goal, the community total can reveal roughly how much someone else read, though not who.
- Changing the daily goal recalculates past streaks. The public website always says 10.
- Photographs are from Unsplash and are placeholders until the client supplies its own.
