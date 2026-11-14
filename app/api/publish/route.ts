import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { inferArticleCategory, parseArticleMarkdown } from '@/lib/parse-article';
import { readLocalArchive, writeLocalArchive } from '@/lib/local-archive-store';
import type { Article, Resource } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LOCAL_DEMO_TOKEN = 'local-development-archive-token-123456';

function constantTimeMatch(provided: string, expected: string) {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function extractMeta(raw: string, label: string) {
  const wanted = label.toLowerCase();
  const line = raw.split(/\r?\n/).find((candidate) => {
    const plain = candidate.replace(/\*/g, '').trim().toLowerCase();
    return plain.startsWith(`${wanted}:`);
  });
  return line ? line.replace(/\*/g, '').trim().split(':').slice(1).join(':').trim() : '';
}

function makeSlug(input: string) {
  return input.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 75) || 'article';
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function publishToLocalArchive(body: Record<string, unknown>, contentHash: string, parsed: ReturnType<typeof parseArticleMarkdown>, category: string, topics: string[], coverImage: string | null) {
  const archive = await readLocalArchive();
  const duplicate = archive.articles.find((article) => article.content_hash === contentHash);
  if (duplicate) {
    return NextResponse.json({ ok: true, duplicate: true, article: duplicate, message: 'This article is already in your local archive.' });
  }

  let slug = parsed.slug || makeSlug(parsed.title);
  if (archive.articles.some((article) => article.slug === slug)) slug = `${slug}-${contentHash.slice(0, 6)}`;
  const now = new Date().toISOString();
  const article: Article = {
    id: randomUUID(), slug, title: parsed.title, subtitle: parsed.subtitle, content: parsed.content,
    category, topics, reading_minutes: parsed.reading_minutes, summary: parsed.summary,
    resources: parsed.resources, references: parsed.references, cover_image: coverImage,
    is_favorite: false, created_at: now, updated_at: now, progress: 0,
    reading_status: 'unread', content_hash: contentHash,
    source_url: typeof body.source_url === 'string' ? body.source_url.slice(0, 2000) : null,
  };
  const importedResources: Resource[] = parsed.resources.map((resource) => ({
    ...resource,
    id: randomUUID(),
    topic: resource.topic ?? topics[0] ?? category,
    source_article_id: article.id,
    status: 'unread',
  }));
  archive.articles.unshift(article);
  archive.resources.unshift(...importedResources);
  await writeLocalArchive(archive);
  return NextResponse.json({ ok: true, duplicate: false, article, summary_points: parsed.summary.length, reading_resources: parsed.resources.length, mode: 'local-demo' });
}

export async function POST(request: NextRequest) {
  try {
    const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const ownerId = process.env.ARCHIVE_OWNER_ID;
    const isLocalDemo = process.env.NODE_ENV !== 'production' && (!supabaseServiceKey || !supabaseUrl || !ownerId);
    const expectedToken = process.env.PUBLISH_TOKEN || (process.env.NODE_ENV !== 'production' ? LOCAL_DEMO_TOKEN : undefined);

    if (!expectedToken) {
      return NextResponse.json({ error: 'Publishing is not configured. Add PUBLISH_TOKEN and the Supabase server environment variables.' }, { status: 503 });
    }
    const auth = request.headers.get('authorization') ?? '';
    const suppliedToken = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!suppliedToken || !constantTimeMatch(suppliedToken, expectedToken)) {
      return NextResponse.json({ error: 'Invalid publishing token.' }, { status: 401 });
    }

    const body = await request.json() as Record<string, unknown>;
    const raw = typeof body.text === 'string' ? body.text.trim() : '';
    if (raw.length < 250) return NextResponse.json({ error: 'The selected response is too short to publish. Select the completed article response.' }, { status: 400 });
    if (raw.length > 250_000) return NextResponse.json({ error: 'This response is too large. The current limit is 250,000 characters.' }, { status: 413 });

    const parsed = parseArticleMarkdown(raw);
    const category = inferArticleCategory(parsed.title, parsed.subtitle ?? '', parsed.content, extractMeta(raw, 'Category'));
    const topicText = extractMeta(raw, 'Topics');
    const topics = topicText ? topicText.split(/[,;|]/).map((topic) => topic.trim()).filter(Boolean).slice(0, 12) : [category];
    const suppliedCover = typeof body.cover_image === 'string' ? body.cover_image.trim() : '';
    const coverImage = /^https:\/\//i.test(suppliedCover) && !/\.(svg)(?:[?#]|$)/i.test(suppliedCover) ? suppliedCover.slice(0, 4000) : null;
    const contentHash = createHash('sha256').update(raw).digest('hex');

    // Local-only file storage lets you test the complete ChatGPT → website flow
    // before creating Supabase/Vercel accounts. Production always requires Supabase.
    if (isLocalDemo) {
      return await publishToLocalArchive(body, contentHash, parsed, category, topics, coverImage);
    }

    if (!supabaseServiceKey || !supabaseUrl || !ownerId || !isUuid(ownerId)) {
      return NextResponse.json({ error: 'Supabase publishing configuration is incomplete or ARCHIVE_OWNER_ID is not a valid user UUID.' }, { status: 503 });
    }
    const supabase = createClient(supabaseUrl, supabaseServiceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: duplicate, error: duplicateError } = await supabase.from('articles').select('id,slug,title').eq('user_id', ownerId).eq('content_hash', contentHash).maybeSingle();
    if (duplicateError) throw duplicateError;
    if (duplicate) return NextResponse.json({ ok: true, duplicate: true, article: duplicate, message: 'This article is already in your archive.' });

    let slug = parsed.slug || makeSlug(parsed.title);
    const { data: slugRow, error: slugError } = await supabase.from('articles').select('id').eq('user_id', ownerId).eq('slug', slug).maybeSingle();
    if (slugError) throw slugError;
    if (slugRow) slug = `${slug}-${contentHash.slice(0, 6)}`;

    const { data: saved, error } = await supabase.from('articles').insert({
      user_id: ownerId, slug, title: parsed.title, subtitle: parsed.subtitle, content: parsed.content,
      category, topics, reading_minutes: parsed.reading_minutes, summary: parsed.summary,
      resources: parsed.resources, source_references: parsed.references, cover_image: coverImage,
      is_favorite: false, content_hash: contentHash,
      source_url: typeof body.source_url === 'string' ? body.source_url.slice(0, 2000) : null,
      source: 'chatgpt-extension',
    }).select('id,slug,title,created_at').single();
    if (error) throw error;

    if (parsed.resources.length) {
      const rows = parsed.resources.map((resource) => ({
        user_id: ownerId, title: resource.title, resource_type: resource.kind,
        author: resource.author ?? null, description: resource.description ?? null,
        why_read: resource.why_read ?? null, url: resource.url ?? null,
        topic: resource.topic ?? (topics[0] ?? category), status: 'unread', source_article_id: saved.id,
      }));
      const { error: resourceError } = await supabase.from('reading_list_items').insert(rows);
      if (resourceError) console.warn('Article saved but some reading-list resources were not saved:', resourceError.message);
    }

    return NextResponse.json({ ok: true, duplicate: false, article: saved, summary_points: parsed.summary.length, reading_resources: parsed.resources.length });
  } catch (error: unknown) {
    console.error('Publish endpoint error:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Unexpected publishing error.' }, { status: 500 });
  }
}
