# The Intellectual Archive — complete deployment guide

This guide takes the finished project from your computer to a private, live website. It uses GitHub, Supabase and Vercel free tiers. Article writing remains inside your existing ChatGPT account. **No OpenAI API key or paid AI API is required.** The Chrome extension publishes only the ChatGPT response you click.

## What you will have at the end

- A private website on a free `*.vercel.app` URL.
- Supabase authentication and a private PostgreSQL database.
- Your articles, 10-point summaries, reading resources, references, highlights and reading progress stored in the cloud.
- Recoverable Trash and named article collections.
- A simple ordered **Queue** for articles you want to read next. Add from a card or reader, reorder with up/down arrows, and remove when finished.
- The Chrome extension pointed at the live site.

## Before you begin: preserve your local articles

1. Open the current local Archive at `http://localhost:3000`.
2. Open **Settings → Download archive backup** and save the JSON file somewhere safe.
3. Also keep a copy of the project's `.archive-demo/archive.json` file if it exists.
4. Do not delete the old project folder until the hosted library has been checked.

The local demo archive and the cloud database are separate. The project includes a one-time importer to move a Settings JSON backup into Supabase after you create the database and owner account. The importer also transfers trashed articles, resources, highlights, reading progress and queue positions. It creates new cloud article IDs and updates linked records accordingly. Run it once only.

## Step 1 — Download and extract the final project

Download `Intellectual-Archive-Final.zip` and extract it. Open the inner `intellectual-archive` folder—the folder containing `package.json`.

The project requires Node.js 20.9 or newer. Download the LTS version from https://nodejs.org/ if you need it.

To run locally:

```bash
npm install
npm run dev
```

On Windows, double-click `START-LOCAL-WINDOWS.bat`. Open http://localhost:3000. Keep the terminal window open while using the local website.

## Step 2 — Create a private GitHub repository

1. Create/sign in to a free account at https://github.com/.
2. Choose **New repository**.
3. Repository name: `intellectual-archive`.
4. Visibility: **Private**.
5. Do not initialise it with a README, licence or `.gitignore`; the project already includes these.
6. Install Git from https://git-scm.com/downloads if it is not installed.
7. Open PowerShell or Command Prompt in the extracted project folder (where `package.json` lives).
8. Run these commands, replacing `YOUR_GITHUB_USERNAME`:

```bash
git init
git add .
git commit -m "Initial Intellectual Archive"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/intellectual-archive.git
git push -u origin main
```

9. Refresh your GitHub repository and confirm the source files are present.

**Security check before pushing:** `.gitignore` excludes `.env.local`, `.env`, `.archive-demo/`, `node_modules/` and `.next/`. Never commit passwords, Supabase secret keys or your publishing token. If Git says there is nothing to commit, that is fine if the files are already pushed.

## Step 3 — Create your Supabase project

1. Create a free account at https://supabase.com/.
2. Click **New project**.
3. Name it `intellectual-archive`.
4. Choose a strong database password and store it in your password manager. This is not the same as your Archive website login.
5. Choose the nearest available region to you (Mumbai if offered).
6. Wait for the database to finish provisioning.
7. Open **SQL Editor → New query**.
8. In the extracted project, open `supabase/schema.sql` and copy the entire file.
9. Paste it into the SQL Editor and click **Run**.
10. Confirm it finishes successfully. This creates the tables, indexes, Row Level Security policies and `queue_order` column.

If you are upgrading an older Supabase project rather than creating a new one, run the migrations in order if the corresponding columns do not already exist:

- `supabase/migrations/20261113_trash_and_collections.sql`
- `supabase/migrations/20261113_reading_queue.sql`

The SQL uses `IF NOT EXISTS`, so these migrations are safe to run on a project that already has those columns.

## Step 4 — Create your private Archive login

1. In Supabase, open **Authentication → Users**.
2. Choose **Add user** / **Create user**.
3. Enter the email and password you want to use to sign in to your Archive website.
4. If there is a **Confirm email** option, enable/confirm the user so you can sign in immediately.
5. Create the user.
6. If Supabase offers a **Confirm email** option, confirm the account so you can sign in immediately.
7. After creating your owner account, open **Authentication → Settings / User Signups** and disable public signups if that option is available. This is a personal private archive; you do not need public registration.
8. Copy the user's **UID**. This is your `ARCHIVE_OWNER_ID`.

Keep your login password private. Do not send it to ChatGPT or put it in GitHub.

## Step 5 — Copy the Supabase project values

In the Supabase dashboard, open **Project Settings → API Keys** (the exact menu wording may change). Collect:

1. **Project URL** — looks like `https://abcdefgh.supabase.co`.
2. **Publishable key** — usually starts with `sb_publishable_`. This is the browser key and is protected by Row Level Security.
3. **Secret key** — usually starts with `sb_secret_`. This is server-only and bypasses Row Level Security. Never expose it in browser code or a `NEXT_PUBLIC_` variable.

The project also supports legacy `anon` / `service_role` keys as fallbacks, but use the newer publishable/secret keys if the dashboard provides them.

## Step 6 — Generate the extension publishing token

On Windows, open Command Prompt or PowerShell and run:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the generated long string into your password manager. It is the private shared token between your extension and the server. It is **not** an OpenAI API key and has no usage charge.

## Step 7 — Deploy the website on Vercel

1. Create/sign in to https://vercel.com/ using your GitHub account.
2. Click **Add New → Project**.
3. Import the private `intellectual-archive` repository.
4. Framework should be detected as **Next.js**. Keep Root Directory as `./`.
5. Before clicking Deploy, open **Environment Variables** and add the following five variables exactly as written:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable key |
| `SUPABASE_SECRET_KEY` | Your Supabase secret key |
| `PUBLISH_TOKEN` | The long random token generated in Step 6 |
| `ARCHIVE_OWNER_ID` | The Supabase Auth user UID from Step 4 |

Add them to the **Production** environment. You can also select Preview if you intend to use preview deployments.

6. Click **Deploy**.
7. Wait for the build to complete. Vercel will show a URL similar to `https://intellectual-archive-yourname.vercel.app`.
8. Open that URL and sign in with the email and password from Step 4.

If deployment fails, open the deployment's **Build Logs** and inspect the first actual error. Do not share any secret environment-variable values when asking for help.

**Free-plan note:** Vercel Hobby is intended for personal, non-commercial projects and is subject to its usage limits. The free `vercel.app` address is enough; you do not need to buy a domain.

## Step 8 — (Optional) Import articles from your local demo archive

Do this only if you already published articles into your local demo version and want to carry them into the cloud. If you have no local articles worth keeping, skip to Step 9.

1. Ensure the Supabase schema has been created and the owner user exists.
2. In the project folder, create a file named `.env.local` (it is ignored by Git).
3. Put these values in it, using your real values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY
ARCHIVE_OWNER_ID=YOUR_SUPABASE_AUTH_USER_UUID
```

4. Copy your Settings backup JSON into the project folder or note its full path.
5. Run this command from the project folder (replace the path):

```bash
npm install
npm run import:backup -- "C:\Users\YOUR_NAME\Downloads\intellectual-archive-backup.json"
```

6. The script reports how many articles, resources and highlights it imported. It also preserves reading progress, trashed state, collections and queue order.
7. Sign in to the Vercel website and verify your articles, Trash, reading list, highlights and Queue.

**Run this importer once only.** It creates new cloud article IDs. Re-running it will create duplicate articles/resources/highlights. Keep the JSON backup until you have verified the cloud copy.

## Step 9 — Connect the Chrome extension to the live website

1. On the desktop Chrome profile where you use ChatGPT, open `chrome://extensions`.
2. If the Archive extension is not installed there, enable **Developer mode → Load unpacked** and select the final project's `extension/` folder.
3. Open the extension's **Details → Extension options**.
4. Set **Archive URL** to your Vercel URL, e.g. `https://intellectual-archive-yourname.vercel.app` (no trailing slash).
5. Set **Publishing token** to the exact same value you entered as `PUBLISH_TOKEN` in Vercel.
6. Save the connection and approve Chrome's permission request for your Vercel domain.
7. Reload the ChatGPT tab.
8. Generate a test article and click **Publish to Archive** beneath the completed assistant response.
9. Return to the Vercel website and refresh. Confirm the article and its summary/resources appear.

The extension works on desktop Chrome/Chromium. It does not publish from the ChatGPT mobile app. You choose each response and click the button; it does not silently publish every chat message.

## Step 10 — Test the finished website

- Sign in and sign out.
- Publish one new article from ChatGPT.
- Add an article to the Queue from its card or reader page.
- Open **Queue**, move an article up/down, and remove it.
- Move an article into a named collection.
- Move an article to Trash, restore it, and permanently delete a disposable test article.
- Open an article, test reading progress, favourite, highlights and notes.
- Download a JSON backup from Settings.
- Open the website on your phone to confirm the responsive layout.

## Keeping it free and safe

- No OpenAI API key is used. ChatGPT generates the article; the extension transfers the response you select.
- Supabase Free has quotas and may pause projects after a period of inactivity. It does not include automatic database backups; download the Archive JSON backup periodically.
- Vercel Hobby is free for personal, non-commercial projects and has usage limits. Review current provider terms before relying on it for anything beyond personal use.
- Keep `SUPABASE_SECRET_KEY` and `PUBLISH_TOKEN` only in Vercel server environment variables and your password manager.
- Never prefix the secret key or publishing token with `NEXT_PUBLIC_`.
- If the publishing token is exposed, generate a new token, update Vercel, redeploy, and update the extension Options.
- The site is private behind Supabase sign-in. Do not enable public access or weaken the database RLS policies.

## Troubleshooting

- **401 Invalid publishing token:** extension token and Vercel `PUBLISH_TOKEN` differ. Copy them carefully and redeploy after changing Vercel variables.
- **503 Publishing is not configured:** one or more server environment variables are missing. Add them and redeploy.
- **500 Article could not be saved:** check that `ARCHIVE_OWNER_ID` is the UID of an existing Supabase Auth user and that `supabase/schema.sql` ran successfully.
- **Database error mentioning `queue_order`:** run `supabase/migrations/20261113_reading_queue.sql` in Supabase SQL Editor.
- **Database error mentioning `deleted_at` or `collection`:** run `supabase/migrations/20261113_trash_and_collections.sql`.
- **Build fails on Vercel:** inspect the first error in Build Logs; ensure the repository root contains `package.json` and `next.config.ts`.
- **Extension button disappears:** reload the extension from `chrome://extensions` and refresh ChatGPT. ChatGPT can change its webpage structure, requiring an extension update.
