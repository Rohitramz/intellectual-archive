# The Intellectual Archive

A private, minimalist reading library for long-form articles generated in ChatGPT. It includes a Next.js website, a Supabase/Postgres schema, and a Chrome Manifest V3 extension that adds a **Publish to Archive** button to ChatGPT assistant responses.

## What it does

- Editorial-style homepage and article library
- Long-form article reader with a collapsible 10-point summary
- Search across article text, titles, topics, books and saved resources; category filters and sorting
- Categories, named collections, favourites, reading status and reading progress
- A simple ordered reading queue for articles, with add/remove and move-up/move-down controls
- Recoverable Trash: move articles out of the library, restore them, or permanently delete them
- Simple ordered article Queue with add/remove and move-up/move-down controls
- Reading list for books and external articles
- Highlights and personal notes attached to passages
- One-click JSON backup of the article library, reading list and highlights
- Private Supabase authentication and Row Level Security
- One-click publishing from desktop ChatGPT through a Chrome extension
- No OpenAI API calls, AI API keys, or AI usage charges
- Demo mode that works locally without any accounts (reading state in browser local storage; extension imports in a local JSON file)

## Important publishing behaviour

The extension deliberately adds a **Publish to Archive** button to each ChatGPT assistant response. You choose the response and click once. It does not silently scrape or publish every message. The extension sends only the selected response to your configured archive URL, authenticated with your private publishing token.

The extension currently targets desktop Chrome/Chromium browsers and ChatGPT at `chatgpt.com` / `chat.openai.com`. ChatGPT's webpage DOM can change; if OpenAI changes the message markup, the button selector in `extension/content.js` may need an update.

## Run locally (no accounts or API keys)

Requirements: Node.js 20.9+ and a desktop Chromium browser.

```bash
npm install
npm run dev
```

On Windows, you can also double-click `START-LOCAL-WINDOWS.bat`; on macOS/Linux, run `./start-local.sh`. Open http://localhost:3000. The site starts in demo mode with sample articles. The browser app stores reading progress, highlights and other local changes in local storage. Articles published through the extension are saved on the development server in `.archive-demo/archive.json` (this folder is ignored by Git).

To test the complete ChatGPT → Archive flow before creating any accounts:

1. Open `chrome://extensions` in Chrome/Edge and enable Developer mode.
2. Select **Load unpacked** and choose this project's `extension/` folder.
3. Open the extension's Options. Enter `http://localhost:3000` as the archive URL and `local-development-archive-token-123456` as the token.
4. Open ChatGPT on desktop. When an article response is complete, click **Publish to Archive** below that response.
5. Switch back to the local Archive tab. It refreshes its imported article list when the window regains focus.

The local publishing token and file-backed store work only in development. Production publishing requires the Supabase environment variables described in `SETUP.md`.

## Production setup

When you are ready to put the library online, follow [`DEPLOYMENT-GUIDE.md`](./DEPLOYMENT-GUIDE.md) (or the shorter [`SETUP.md`](./SETUP.md)). In brief:

1. Push this folder to a private GitHub repository.
2. Create a Supabase project and run `supabase/schema.sql` in SQL Editor.
3. Create your Supabase Auth user and copy its UUID.
4. Import the repository into Vercel and configure the environment variables in `.env.example`.
5. Generate a strong `PUBLISH_TOKEN` locally.
6. Deploy the website.
7. Load the `extension/` folder in Chrome via `chrome://extensions` → Developer mode → Load unpacked.
8. Configure the extension with your deployed website URL and the same publishing token.

## Environment variables

| Variable | Public? | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable/anon key; database access is still protected by RLS |
| `SUPABASE_SECRET_KEY` | **No** | Server-side publishing route only; bypasses RLS |
| `PUBLISH_TOKEN` | **No** | Shared secret used by the extension to authenticate publishes |
| `ARCHIVE_OWNER_ID` | **No** | UUID of the one Supabase Auth user who owns the archive |

Never put `SUPABASE_SECRET_KEY` or `PUBLISH_TOKEN` in a `NEXT_PUBLIC_` variable, source file, or Git repository.

## Article format

The import parser handles ordinary Markdown, but extracts metadata most reliably when the response includes:

- `# Article title`
- `**Category:** History & Civilisation`
- `**Topics:** Rome, Institutions, Empire`
- `## 10-point summary` followed by exactly ten numbered takeaways
- `## Further reading: Books`
- `## Further reading: Articles`
- `## References`

Copy the recommended reusable prompt from the website's Settings page or use `ARTICLE_PROMPT.md`.

## Project structure

```text
app/                 Next.js routes and publishing API
components/          UI, auth gate, article cards, data provider
lib/                 Types, demo data, Supabase client, Markdown parser
supabase/schema.sql  Tables, indexes, triggers and RLS policies
scripts/              One-time local JSON backup importer for Supabase
supabase/migrations/  Incremental SQL migrations for existing projects
scripts/import-backup.mjs  One-time migration of a local JSON backup into Supabase
extension/           Chrome Manifest V3 publisher extension
SETUP.md             Account and deployment walkthrough
ARTICLE_PROMPT.md    Reusable ChatGPT article-format prompt
```

## Current limitations

- Publishing requires one click per selected ChatGPT response; there is no supported way for this extension to publish from the Android ChatGPT app.
- The website stores and displays articles; it does not call an AI model. The 10-point summary and further reading must be included in the ChatGPT response. The website extracts them without generating anything via an API. AI chat/Q&A inside the reader and automatic AI recommendations are intentionally not included because they would require a separately billed AI API.
- Free hosting/database quotas can change. Supabase Free projects may pause after a period of inactivity and do not include automatic backups. Export important data periodically. Local demo imports live in `.archive-demo/archive.json` on the computer running Next.js.
- The sample articles in demo mode are illustrative content. Delete them after connecting your own database if you do not want them.
