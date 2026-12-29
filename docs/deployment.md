# Deploy to Netlify

## 1. Supabase project
Create a production project and apply the migrations (`npx supabase link`, then `npx supabase db push`). Do not load demo data. The demo script refuses any database that is not on your own computer.

## 2. Netlify site
Import the GitHub repository. `netlify.toml` already holds the build settings, and Netlify applies its Next.js adapter by itself. Add these environment variables before the first build:

| Variable | Needed | Where it comes from |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yes | The final address, for example `https://example.com`, with no slash at the end |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase > Project Settings |
| `SUPABASE_SERVICE_ROLE_KEY` | Recommended, secret | Supabase secret or service_role key. Used only for the shared rate limiter |
| `BEEHIIV_API_KEY`, `BEEHIIV_PUBLICATION_ID` | For the newsletter, secret | Beehiiv > Settings > API |
| `NEXT_PUBLIC_GTM_ID` or `NEXT_PUBLIC_GA_MEASUREMENT_ID` | For analytics | Google. See [analytics.md](analytics.md) |
| `GA4_PROPERTY_ID`, `GA4_CLIENT_EMAIL`, `GA4_PRIVATE_KEY` | For visitor numbers, secret | A Google Cloud service account with Viewer access to the GA4 property |

Values that start with `NEXT_PUBLIC_` are built into the site, so redeploy after changing one.

## 3. Supabase Auth settings
- **URL Configuration**: set the Site URL to the production address and add `https://your-address/**` to the redirect URLs.
- **Sign In / Providers > Email**: keep **Confirm email** on and set the minimum password length to 10.
- **Emails > SMTP**: connect a real email provider. The built-in sender is for testing and only delivers a few messages.
- **Emails > Templates**: paste in these files, with their subjects. They work even when the link is opened on another device.

| Template | File | Subject |
|---|---|---|
| Confirm signup | `supabase/templates/confirmation.html` | Confirm your email for BookBully |
| Reset password | `supabase/templates/recovery.html` | Reset your BookBully password |
| Change email address | `supabase/templates/email_change.html` | Confirm your new email for BookBully |

## 4. Before launch
- [ ] Apply the brand kit (`app/globals.css`, `lib/fonts.ts`, `components/ui/logo.tsx`)
- [ ] Add the contact email and social links in `lib/site.ts`
- [ ] Have the privacy policy and terms reviewed, then set `legalReviewed` to `true`
- [ ] Confirm the rules in [calculations.md](calculations.md)
- [ ] Give the founder access ([founder-setup.md](founder-setup.md)) and activate the first community goal
- [ ] Register, reset a password and subscribe once on the live site
- [ ] Turn on database backups in Supabase
