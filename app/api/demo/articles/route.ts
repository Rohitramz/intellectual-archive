import { NextResponse } from 'next/server';
import { readLocalArchive, writeLocalArchive } from '@/lib/local-archive-store';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Local demo storage is available only in development.' }, { status: 404 });
  }
  try {
    const archive = await readLocalArchive();
    return NextResponse.json(archive, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not read local archive storage.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'Local demo storage is available only in development.' }, { status: 404 });
  try {
    const body = await request.json() as { id?: string; action?: string; collection?: string | null };
    if (!body.id || !body.action) return NextResponse.json({ error: 'Article ID and action are required.' }, { status: 400 });
    const archive = await readLocalArchive();
    const article = archive.articles.find((item) => item.id === body.id);
    if (!article) return NextResponse.json({ error: 'Article not found.' }, { status: 404 });
    if (body.action === 'trash') { article.deleted_at = new Date().toISOString(); article.queue_order = null; }
    else if (body.action === 'restore') article.deleted_at = null;
    else if (body.action === 'move') article.collection = typeof body.collection === 'string' && body.collection.trim() ? body.collection.trim().slice(0, 80) : null;
    else return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
    article.updated_at = new Date().toISOString();
    await writeLocalArchive(archive);
    return NextResponse.json({ ok: true, article });
  } catch { return NextResponse.json({ error: 'Could not update local article.' }, { status: 500 }); }
}

export async function DELETE(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Local demo storage is available only in development.' }, { status: 404 });
  }
  try {
    const body = await request.json() as { id?: string };
    if (!body.id) return NextResponse.json({ error: 'Article ID is required.' }, { status: 400 });
    const archive = await readLocalArchive();
    archive.articles = archive.articles.filter((article) => article.id !== body.id);
    archive.resources = archive.resources.filter((resource) => resource.source_article_id !== body.id);
    await writeLocalArchive(archive);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not delete local article.' }, { status: 500 });
  }
}
