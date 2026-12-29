# How the numbers are worked out

No total is ever stored. Every figure is calculated from the `reading_check_ins` table, so correcting 25 pages to 20 lowers the personal, community and founder totals by five. The rules live in one place, `supabase/migrations/20260101000200_rules_and_security.sql`, and every dashboard and export uses them.

| Figure | Rule |
|---|---|
| Today | The calendar day in the member's own time zone |
| Goal day | A day with 10 pages or more |
| Total pages | The sum of all check-ins |
| Weekly pages | The sum of the last seven days, today included, shown against 70 |
| Streak | Goal days in a row ending today, or yesterday while today is unfinished. A missed or short day ends it. There is no freeze or repair |
| Consistency | Goal days divided by elapsed eligible days. Days before joining and future days do not count. Today counts once its goal is met |
| Focus quality | Distraction-free sessions divided by all sessions. A day with zero pages is not a session |
| Community total | All check-ins dated inside the active goal. The founder's own reading counts too |
| Active reader | Logged at least one page in the last seven days |
| Goal completion | Check-ins at the goal divided by all check-ins that day |
| Week N retention | Of members whose Nth week after joining has fully passed, the share who read at least once on days 7N to 7N+6 |

## Assumptions for the founder to confirm

1. **Streak definition**, as above.
2. **A week is the last seven days**, not Monday to Sunday. Weekly engagement in the founder portal uses Monday to Sunday.
3. **Late check-ins**: a missed day can be added until the end of the next day. A longer window would let members repair a broken streak.
4. **Corrections**: page counts can be corrected for 30 days.
5. **Active reader** means seven days.
6. **Optional modules** are off: My Books, Things Learned, new words, weekly challenges. The optional book name field on the check-in is on.
7. **A daily limit of 2,000 pages** protects the shared total from typing mistakes.

Items 3 to 6 can be changed in the founder portal under Settings.
