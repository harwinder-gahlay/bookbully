# Run BookBully on Windows

You need [Node.js 22 or newer](https://nodejs.org) and a free [Supabase](https://supabase.com) account. Everything below is typed in the terminal inside Visual Studio Code (**Terminal > New Terminal**), in the project folder.

If PowerShell says that running scripts is disabled, choose **Command Prompt** from the arrow beside the **+** in the terminal panel.

## 1. Put the files in your repository

1. In GitHub Desktop choose **Repository > Show in Explorer**.
2. Extract the zip straight into that folder. `package.json` must sit directly inside `bookbully`, not in a second folder.
3. Back in GitHub Desktop, enter a summary such as "Add BookBully app", then choose **Commit to main** and **Push origin**.

Secrets are safe: `.env.local`, which you create in step 4, is ignored by Git.

## 2. Install

```
npm install
```

## 3. Create the database

1. In Supabase choose **New project**. Keep the database password it gives you.
2. Copy the project reference. It is the part of the dashboard address after `/project/`.
3. Run these one at a time. The second asks for the database password.

```
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

If you would rather not use the terminal, open the **SQL Editor** in Supabase and run each file in `supabase/migrations` in order. Pick one way and stay with it.

## 4. Add your settings

Copy `.env.example`, name the copy `.env.local`, and fill in two values from Supabase (**Project Settings > API Keys**, and **Data API** for the address):

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your publishable (or anon) key
```

Leave the rest empty for now. The app says clearly which services are not connected.

## 5. Allow local sign-in links

In Supabase open **Authentication > URL Configuration**:

- Site URL: `http://localhost:3000`
- Redirect URLs: add `http://localhost:3000/**`

Optional for a first look: open **Authentication > Emails** and paste in the three BookBully templates listed in [deployment.md](deployment.md#3-supabase-auth-settings).

## 6. Start it

```
npm run dev
```

Open <http://localhost:3000>, join with your own email, and click the link you receive. Supabase's built-in email only sends a few messages an hour, and only to people in your Supabase organization, so use your Supabase account's address for the first test.

Supabase's standard emails also work, as long as you open the link in the same browser you registered with.

To open the founder portal, follow [founder-setup.md](founder-setup.md).
