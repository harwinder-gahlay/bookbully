# Analytics

Google's scripts load only after a visitor chooses **Allow**. The answer can be changed from the footer. With no ID configured, neither the scripts nor the question appear.

Set **one** ID. With `NEXT_PUBLIC_GTM_ID` the site loads Tag Manager, and you add a GA4 tag there that fires on the events below. With only `NEXT_PUBLIC_GA_MEASUREMENT_ID` the site sends the events to GA4 directly. In GA4, turn off enhanced measurement for page changes, because the site reports those itself.

| Event | When |
|---|---|
| `page_view` | A public or member page opens. Founder pages are never reported |
| `join_cta_click` | A Join button is pressed, with its `placement` |
| `registration_started` | The first change in the registration form |
| `registration_completed` | The form is accepted, before the email is confirmed |
| `login_completed` | Sign-in succeeds |
| `newsletter_signup_completed` | The newsletter form succeeds |
| `check_in_completed` | A check-in is saved |
| `community_viewed` | The community page opens |
| `challenge_submission_completed` | A challenge response is sent |

Events carry only the page address without its query string. Names, emails, page counts, distraction answers and reflections cannot be attached, because `lib/analytics/events.ts` lists every allowed parameter.

The founder portal keeps two sources apart: member activity comes from the database, while website visitors come from GA4 and count only people who allowed analytics.
