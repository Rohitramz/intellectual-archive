import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const backupPath = process.argv[2];
if (!backupPath) {
  console.error('Usage: npm run import:backup -- path/to/intellectual-archive-backup.json');
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const userId = process.env.ARCHIVE_OWNER_ID;
if (!url || !secret || !userId) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, or ARCHIVE_OWNER_ID in .env.local.');
  process.exit(1);
}

const backup = JSON.parse(await readFile(backupPath, 'utf8'));
const articles = [...(backup.articles ?? []), ...(backup.trashedArticles ?? [])];
if (!articles.length) {
  console.log('No articles found in this backup.');
  process.exit(0);
}
const supabase = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
const idMap = new Map();
let importedArticles = 0;
let importedResources = 0;
let importedHighlights = 0;

for (const article of articles) {
  const id = randomUUID();
  const slug = (article.slug || article.title || 'article').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 75) || `article-${id.slice(0, 8)}`;
  const row = {
    id, user_id: userId, slug: `${slug}-${id.slice(0, 6)}`,
    title: article.title || 'Untitled article', subtitle: article.subtitle ?? null,
    content: article.content || '', category: article.category || 'Uncategorised',
    topics: article.topics ?? [], reading_minutes: article.reading_minutes ?? 1,
    summary: article.summary ?? [], resources: article.resources ?? [],
    source_references: article.references ?? [], cover_image: article.cover_image ?? null,
    is_favorite: Boolean(article.is_favorite), content_hash: null,
    source_url: article.source_url ?? null, deleted_at: article.deleted_at ?? null,
    collection: article.collection ?? null, queue_order: article.queue_order ?? null,
    source: 'backup-import', created_at: article.created_at || new Date().toISOString(),
  };
  const { error } = await supabase.from('articles').insert(row);
  if (error) throw new Error(`Article import failed (${row.title}): ${error.message}`);
  idMap.set(article.id, id);
  importedArticles++;
  const progress = Math.max(0, Math.min(100, Number(article.progress ?? 0)));
  const status = article.reading_status || (progress >= 95 ? 'finished' : progress > 0 ? 'reading' : 'unread');
  const { error: stateError } = await supabase.from('reading_state').upsert({ user_id: userId, article_id: id, progress, status }, { onConflict: 'user_id,article_id' });
  if (stateError) throw new Error(`Reading progress import failed for ${row.title}: ${stateError.message}`);
}

const resourceRows = (backup.resources ?? []).map((r) => ({
  user_id: userId, title: r.title || 'Untitled resource', resource_type: r.kind || 'other',
  author: r.author ?? null, description: r.description ?? null, why_read: r.why_read ?? null,
  url: r.url ?? null, topic: r.topic ?? null, status: r.status || 'unread',
  source_article_id: idMap.get(r.source_article_id) ?? null,
}));
if (resourceRows.length) {
  const { error } = await supabase.from('reading_list_items').insert(resourceRows);
  if (error) throw new Error(`Reading-list import failed: ${error.message}`);
  importedResources = resourceRows.length;
}

const highlightRows = (backup.highlights ?? []).filter((h) => idMap.has(h.article_id)).map((h) => ({
  user_id: userId, article_id: idMap.get(h.article_id), quote: h.quote, note: h.note ?? null,
}));
if (highlightRows.length) {
  const { error } = await supabase.from('highlights').insert(highlightRows);
  if (error) throw new Error(`Highlights import failed: ${error.message}`);
  importedHighlights = highlightRows.length;
}

console.log(`Imported ${importedArticles} articles, ${importedResources} reading-list resources, and ${importedHighlights} highlights.`);
console.log('Check the website before deleting your local archive. This is a one-time import; do not run it twice unless you intend to create duplicates.');
