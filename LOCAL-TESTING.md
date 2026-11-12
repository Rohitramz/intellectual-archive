# Test the complete app locally — no accounts required

This is the quickest way to try the website and the ChatGPT publisher before creating GitHub, Supabase or Vercel accounts.

## 1. Start the website

Install Node.js 20.9 or later, open a terminal in this project folder, then run:

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. It starts with sample articles in demo mode.

## 2. Install the ChatGPT publisher extension

1. In Chrome or Edge, open `chrome://extensions` (Edge: `edge://extensions`).
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and select the `extension/` folder in this project.
4. Open the extension's **Options** page.
5. Enter the following values:

| Setting | Value |
|---|---|
| Archive website URL | `http://localhost:3000` |
| Publishing token | `local-development-archive-token-123456` |

6. Save the settings and grant the localhost permission when Chrome asks.

## 3. Publish a test article

1. Open ChatGPT in the same desktop browser.
2. Ask ChatGPT to generate an article using `ARTICLE_PROMPT.md` or the prompt in the Archive Settings page.
3. Wait for the answer to finish.
4. Click **Publish to Archive** below that assistant response.
5. Switch back to the Archive tab. When it regains focus, it reloads imported articles. Your test article should appear in the library.

The extension reconstructs Markdown from ChatGPT's rendered response so headings, bold summary points, lists and links can be parsed. If ChatGPT changes its page markup in a future update, the extension's message selector may need adjustment.

## 4. Where local content is stored

- Demo reading progress, favourites, saved resources and highlights: browser local storage.
- Articles published from the extension: `.archive-demo/archive.json` in the project folder.
- `.archive-demo/` is in `.gitignore` and will not be uploaded with your source code by default.

Keep a copy of `archive.json` if you want to preserve locally published articles. This file-backed store is deliberately development-only; it is not used after production deployment.

## 5. When you want an online archive

Follow `SETUP.md`. Production uses Supabase for persistent, authenticated storage and Vercel for hosting. No OpenAI API key is required. In production, set the `PUBLISH_TOKEN` environment variable to a new random value and enter that same value in the extension Options. Do not use the development token on a public website.
