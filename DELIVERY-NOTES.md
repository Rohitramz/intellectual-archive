# Delivery notes

## Included

- Next.js reading website with editorial homepage, library, topic pages, reading list, reader and settings.
- Desktop Chrome Manifest V3 extension that adds **Publish to Archive** to selected ChatGPT responses.
- Supabase schema, authentication and Row Level Security.
- Local demo publishing endpoint and file-backed archive for testing without accounts.
- Article Markdown parser for title, metadata, summary, reading resources and references.
- Article reading progress, favourites, highlights, notes and JSON backup.
- **Trash:** soft-delete articles, restore them, or permanently delete them.
- **Collections:** move articles into named collections and filter the library by collection.
- Detailed deployment walkthrough in `DEPLOYMENT-GUIDE.md`.

## Recent changes

- Added `deleted_at` and `collection` article fields.
- Local demo API now supports trash, restore and move-to-collection actions; permanent delete remains a separate operation.
- Supabase schema includes the new fields and indexes. Existing Supabase projects should run `supabase/migrations/20261113_trash_and_collections.sql`.
- Settings JSON backup now includes trashed articles.
- Library cards expose collection and Trash actions; the sidebar has a Trash section.

## Verification

- TypeScript/TSX source was syntax-transpiled successfully.
- Chrome extension manifest JSON and JavaScript files pass syntax checks.
- A full Next.js build was not run in this environment because dependency installation timed out. On your machine, run `npm install`, `npm run typecheck`, and `npm run build` before deployment.

## Important architecture notes

- No OpenAI API is used. The browser extension publishes only the assistant response selected by the user.
- Local demo imports are stored in `.archive-demo/archive.json` by the local development server. LocalStorage also holds browser-side reading state.
- Production uses Supabase. Existing local demo articles do not automatically migrate into Supabase; export and preserve them before switching.
- The extension uses an explicit click to publish. It does not silently publish every ChatGPT response.


## Final queue addition

- Added a simple ordered article queue, exposed as a single sidebar option.
- Articles can be added/removed from the queue from library cards and the reader toolbar.
- Queue page supports moving articles up/down and removing them.
- Queue order is stored in `articles.queue_order` for Supabase and browser local storage for demo mode.
- Added `supabase/migrations/20261113_reading_queue.sql` for existing databases.
- Added `scripts/import-backup.mjs` and `npm run import:backup` for one-time migration of a Settings JSON backup into Supabase.

## 2026-11-14 dashboard and publishing-quality upgrade

- Replaced the home page with the approved navy-sidebar / warm editorial dashboard composition.
- Added a shared image-cover component with category-specific fallbacks and low-resolution image rejection.
- Improved publishing title cleanup and automatic category inference.
- Updated the Chrome extension to transmit a separate landscape cover-image candidate.
- Added the existing-article metadata cleanup migration at `supabase/migrations/20261114_article_metadata_cleanup.sql`.
- Updated the reusable article prompt and the Settings page prompt copy.
- See `UPGRADE-GUIDE.md` for exact GitHub, Vercel, Supabase and Chrome extension update steps.
