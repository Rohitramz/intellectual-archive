# Account setup and deployment

For a more detailed, beginner-friendly walkthrough (including GitHub commands, Supabase user creation, Vercel environment variables, extension configuration and migration notes), follow [`DEPLOYMENT-GUIDE.md`](./DEPLOYMENT-GUIDE.md).

# Account setup and deployment

This guide is for the optional online deployment stage. You do not need to create any accounts to build or test the complete publishing flow locally. First follow the **Run locally** section in `README.md`; the extension can publish into the local app using the development token. Return to this guide only when you want the archive available on a public URL and synced across devices.

## Before you deploy: update an existing database

If you created your Supabase project using an earlier version of this project, run `supabase/migrations/20261113_trash_and_collections.sql` in Supabase SQL Editor before deploying the updated code. If this is a brand-new database, the updated `supabase/schema.sql` already includes these columns.

## 1. GitHub

1. Create a GitHub account if needed.
2. Create a **private** repository.
3. Upload the contents of this project folder to the repository root (including `package.json`, `app/`, `components/`, `lib/`, `supabase/`, and `extension/`).
4. Do not upload `.env.local` or any secrets.

## 2. Supabase

1. Create a free Supabase project.
2. Open **SQL Editor → New query**.
3. Paste and run the complete `supabase/schema.sql` file.
4. Open **Authentication → Users** and create your personal user. You can alternatively use the website's sign-up form after the first deployment.
5. Copy the user's UUID. This is `ARCHIVE_OWNER_ID`.
6. In **Project Settings → API**, copy the Project URL, the publishable key and secret key (the new key format).

The Supabase secret key is a server secret. Never put it in browser code or a `NEXT_PUBLIC_` variable.

## 3. Publishing token

Generate a random 32-byte token on your own computer:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Save the result somewhere safe. You will enter it in Vercel and in the extension Options. It is not an OpenAI API key and has no usage charge.

## 4. Vercel

1. Create a free Vercel account.
2. Import the private GitHub repository.
3. Before the first deployment, add these environment variables to the project:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY
PUBLISH_TOKEN=YOUR_LONG_RANDOM_SECRET
ARCHIVE_OWNER_ID=YOUR_AUTH_USER_UUID
```

4. Deploy. Vercel will build the Next.js application.
5. After deployment, open the live URL and sign in using the Supabase Auth user you created.

If you create your user through the website after deploying, copy its UUID from Supabase Auth → Users, set `ARCHIVE_OWNER_ID` in Vercel, and redeploy once.

## 5. Chrome extension

1. Extract the project ZIP locally.
2. Open Chrome and visit `chrome://extensions`.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the `extension` folder.
5. Open the extension's **Details → Extension options** page.
6. Enter the Vercel website URL (for example `https://my-archive.vercel.app`) and the exact `PUBLISH_TOKEN` configured in Vercel.
7. Accept Chrome's request to let the extension connect to that website.
8. Open ChatGPT on desktop. A Publish to Archive button should appear under assistant responses.

## 6. Update the Chrome extension connection

After deployment, open `chrome://extensions`, find The Archive, click **Details → Extension options**, and update the Archive URL to your Vercel URL (for example `https://your-project.vercel.app`). Keep the same strong publishing token you set in Vercel. Save and grant the requested host permission. Refresh ChatGPT.

## 7. Test it

Use a small test article with:

- A Markdown H1 title
- `**Category:** Test`
- `**Topics:** Demo, Reading`
- A few paragraphs
- `## 10-point summary` with ten numbered points
- `## Further reading: Books` with one or two books

Click **Publish to Archive** under that ChatGPT response. Confirm it appears on the website, then check the summary and reading list. Re-publishing the same text should be detected as a duplicate.

## 8. Troubleshooting

- **401 Invalid publishing token:** Check that the extension token exactly matches `PUBLISH_TOKEN` in Vercel. Redeploy after changing environment variables.
- **503 Publishing is not configured:** Check all five environment variables and redeploy after setting them. Redeploy after setting them.
- **500 Article could not be saved:** Confirm the SQL schema was run and `ARCHIVE_OWNER_ID` is an existing Auth user UUID.
- **No publisher button in ChatGPT:** Confirm the extension is enabled, ChatGPT is open at `chatgpt.com`, and the extension has permission for the site. Reload the ChatGPT tab. ChatGPT may change its DOM; if so, update the selector in `extension/content.js`.
- **Empty website / cannot sign in:** Confirm the public Supabase URL and anon/publishable key are correct and the SQL schema ran successfully.

## 9. Free-tier notes

Vercel Hobby is intended for personal, non-commercial projects. Supabase Free has resource quotas and can pause projects after a period of inactivity. Free tiers and policies can change. This design has no OpenAI API or audio API dependency.
