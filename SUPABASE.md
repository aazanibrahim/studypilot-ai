# Live shared data with Supabase (optional)

Without any setup StudyPilot keeps everything in the browser. With Supabase turned on, one
**demo school** (a "space") is shared live: a teacher on one laptop sets an assignment and it appears
on the student's phone; a parent blocks the shop and it disappears on the child's device.

All data is still the fictional demo data. Use made-up usernames and practice PINs only.

## How it works

- **Documents.** The shared parts of the app's state are split into small JSON documents
  (`src/lib/cloudDocs.ts`), one row each in the `studypilot_docs` table:
  `profile:<id>` (one person's profile and study data), `classrooms`, `assignments`,
  `announcements`, `community`, `parentControls` and `leaderboard`. Device-only fields
  (which profile is open, fired reminders) never leave the device.
- **Sync** (`src/store/useCloudSync.ts`). On connect the space is downloaded and laid over the local
  copy (the cloud wins); documents the cloud does not have yet are uploaded. Local changes upload
  ~0.7 s after they stop, only the documents that changed. Other devices' changes arrive live through
  Supabase Realtime. **The last change to a document wins**, so two people editing the same thing at
  the same moment can overwrite each other. The local copy keeps working offline and catches up when
  it reconnects.
- **Sign-in** (`src/lib/cloud.ts`). The same username + PIN also sign in to Supabase. No real email
  is used: the login is `<username>@studypilot.test` (a reserved test domain) with a password made
  from the username and PIN. The first time a device-checked PIN is used, the cloud login is created.
  On a new device, signing in with an account that only exists in the cloud downloads it.
- **Security.** Row Level Security (`supabase/schema.sql`) lets only signed-in users of the project
  read or change documents; visitors with just the public key see nothing. Inside the space every
  signed-in user can read and change every document — it is one shared demo school, not a private
  per-user store. PINs are short, so this is demo-level protection, not real security.

## Setup (about 10 minutes)

1. **Create a project** at [supabase.com](https://supabase.com) (sign in with GitHub). Pick any name,
   a strong database password (save it somewhere safe; StudyPilot does not need it) and the region
   closest to you.
2. **Create the table:** Supabase → **SQL Editor** → **New query** → paste all of
   [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
3. **Turn off email confirmation:** **Authentication** → **Sign In / Providers** → **Email** →
   switch off **Confirm email** → **Save**. (StudyPilot never sends real emails.)
4. **Copy the keys:** **Project Settings** → **API** (or **Data API** / **API Keys**). Copy the
   **Project URL** and the **anon public** key (newer projects call it the **publishable** key,
   starting `sb_publishable_`). **Never** copy the `service_role` / secret key into StudyPilot.
5. **Add them to `.env.local`** (git-ignored):

   ```bash
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   # optional: VITE_SUPABASE_SPACE=demo-school
   ```

6. **Restart** `npm run dev:live` (or `npm run dev:lan`). The top bar shows **Cloud: live** once you
   sign in.

### The online copy (GitHub Pages)

The anon/publishable key is public by design, so it can go in the build. In the GitHub repo:
**Settings → Secrets and variables → Actions → Variables → New repository variable**, add
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then re-run the **Deploy to GitHub Pages** workflow.

## Limits

- Last change wins per document; there is no merging of simultaneous edits.
- Deleting an account removes its study data from the cloud, but the Supabase login itself stays
  (removing logins needs the secret key, which the app never has). Remove it in Supabase →
  Authentication → Users if needed.
- Changing a PIN on one device updates the cloud login; other devices keep the old PIN on file and
  will need the new PIN.
- Live AI and email codes are separate features and still need the local server.
