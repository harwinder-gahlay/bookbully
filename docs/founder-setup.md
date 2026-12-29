# Give someone founder access

Nobody can become an administrator from the website or the API. The database refuses to change a role for anyone who is signed in, founders included. Access is granted by someone who controls the Supabase project.

1. The person registers on the website and confirms their email.
2. In Supabase open the **SQL Editor** and run:

   ```sql
   select app.grant_admin('person@example.com');
   ```

3. They open `/admin`. A **Founder portal** link also appears in their member area.

To take access away: `select app.revoke_admin('person@example.com');`

Both take effect on the next page load. Protect the Supabase account itself with two-factor authentication, because it controls everything above.
