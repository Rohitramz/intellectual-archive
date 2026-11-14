# Intellectual Archive — dashboard and publishing-quality upgrade

This release updates the home dashboard to the selected navy-sidebar / warm editorial design, improves image handling and article metadata, and updates the ChatGPT Chrome extension to send a suitable cover image separately from article text.

## What changed

- New dashboard layout inspired by the approved screenshot: navy sidebar, welcome header, search shortcut, featured essay, archive stats, topic/collection tiles, recent essays and continue-reading panel.
- Article cards use a consistent image area, clean typography, clamped descriptions, aligned footers and category-based illustrated fallbacks.
- Existing Markdown markers are cleaned from titles and subtitles when displayed.
- New imports extract the title and subtitle cleanly, infer a best-fit category when the article prompt omitted one, and store topics consistently.
- The extension now selects a likely hero image only from large, landscape images in the selected ChatGPT response. Small logos, icons, square thumbnails and low-resolution images are rejected.
- If an image is missing, broken or too small, the website displays a designed category illustration rather than stretching a tiny image.
- A Supabase migration cleans legacy title wrappers and assigns categories to existing records that are currently Uncategorised. It does not delete articles or change article bodies.
- The Settings page's copyable article prompt has been updated, and `ARTICLE_PROMPT.md` is the full reusable version.

## Before updating

1. Download a JSON backup from the website: Settings → Download archive backup.
2. Keep your current Vercel environment variables unchanged. This release does not require new environment variables.
3. Do not replace `POSTGRES_URL` with a Supabase key or Supabase URL. The app uses the Supabase environment variables already documented in `DEPLOYMENT-GUIDE.md`.

## Update the GitHub repository (recommended: GitHub Desktop)

1. Download and extract `Intellectual-Archive-Design-Upgrade.zip`.
2. Open GitHub Desktop and select your existing `intellectual-archive` repository. If it is not cloned locally, use **File → Clone repository** and select `Rohitramz/intellectual-archive`.
3. Open the local repository folder using **Repository → Show in Explorer**.
4. Copy the contents of the extracted `intellectual-archive` folder into the local repository folder. Allow files to be replaced. Do not delete the hidden `.git` folder.
5. Confirm `.env.local` is not copied or committed. The project `.gitignore` excludes it.
6. In GitHub Desktop, review the changed files. Commit with message `Refresh archive dashboard and publishing pipeline`.
7. Click **Push origin**.
8. Open Vercel → your Intellectual Archive project → Deployments. Vercel should automatically build the new commit. Wait for the deployment to show **Ready**.

Alternative: use the normal Git workflow from the repository root:

```bash
git add .
git commit -m "Refresh archive dashboard and publishing pipeline"
git push origin main
```

## Run the Supabase migration for existing articles

This step updates existing records so old articles currently labelled Uncategorised receive a category and titles wrapped in Markdown bold markers are cleaned in the database.

1. Open Supabase Dashboard and select the project used by the archive.
2. Open **SQL Editor → New query**.
3. Open `supabase/migrations/20261114_article_metadata_cleanup.sql` from the extracted project.
4. Copy the entire SQL file into the SQL Editor.
5. Click **Run** once and confirm it completes successfully.

The migration only updates article metadata (`title`, `category`, and empty `topics`). It leaves article IDs, body text, reading progress, collections, highlights and queue order intact. It is safe to run again.

## Update the Chrome extension

The extension update is required for the improved cover-image extraction.

1. Open `chrome://extensions`.
2. Find the existing Intellectual Archive extension.
3. If it was loaded unpacked, click **Reload** after replacing its local files.
4. Replace the local `extension` folder with the updated `extension` folder from this release, keeping the same folder location if possible.
5. Click **Reload** on the extension card.
6. Open the extension's Options and confirm your existing website URL and publishing token are still present. Do not change the token unless you intentionally rotated `PUBLISH_TOKEN` in Vercel.

If you previously loaded the extension from a different folder, use **Remove** only if necessary, then **Load unpacked** and select the updated `extension` folder. Re-enter the same website URL and publishing token in Options if Chrome has cleared its settings.

## Test the update

1. Open the deployed website and confirm the new dashboard loads.
2. Open the library and check that old titles no longer display `**` markers and categories are no longer generic after the migration.
3. In ChatGPT, generate a fresh article using the prompt in Settings or `ARTICLE_PROMPT.md`.
4. Wait until the response is completely finished.
5. Click **Publish to Archive** once.
6. Confirm the article appears in the website with a clean title, a relevant category, and either a sharp landscape image or the designed category fallback.
7. Open the article and confirm headings, bold text, links, lists and references render correctly.
8. Test queue, favourite, collection and trash actions to confirm existing functionality remains intact.

## If an image still looks wrong

The extension deliberately rejects small, square and extremely wide images. Some websites may still use a high-resolution logo or banner as their only landscape image. In that case the designed category fallback is preferable to showing a misleading or blurry image. The app does not fabricate a subject-specific photograph.

## Build validation note

The source files and extension JavaScript were syntax-checked. A full Next.js production build was not completed in this environment because dependency installation timed out. The first Vercel deployment is the full integration/build check. If it fails, share the complete Vercel build log before making unrelated environment-variable changes.
