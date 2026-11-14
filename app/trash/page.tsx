'use client';

import Link from 'next/link';
import { useArchive } from '@/components/AppProvider';
import { cleanDisplayText } from '@/lib/format';
import { AppShell } from '@/components/AppShell';
import { RotateCcw, Trash2, Clock3 } from 'lucide-react';

export default function TrashPage() {
  const { trashedArticles, restoreArticle, permanentlyDeleteArticle } = useArchive();
  return <AppShell title="Recently deleted" eyebrow="THE TRASH">
    <div className="library-intro"><p>Articles you move here are kept until you permanently delete them. Restore anything you want to bring back to your library.</p><div className="library-total"><strong>{trashedArticles.length.toString().padStart(2, '0')}</strong><span>DELETED ITEMS</span></div></div>
    {trashedArticles.length ? <div className="trash-list">{trashedArticles.map((article) => <article className="trash-item" key={article.id}>
      <div className="trash-copy"><div className="article-meta"><span>{article.category}</span><span>·</span><span><Clock3 size={12}/> {article.reading_minutes} min</span></div><h2>{cleanDisplayText(article.title)}</h2>{article.subtitle && <p>{cleanDisplayText(article.subtitle)}</p>}<small>Moved to Trash {article.deleted_at ? new Date(article.deleted_at).toLocaleDateString() : ''}{article.collection ? ` · Previously in ${article.collection}` : ''}</small></div>
      <div className="trash-actions"><button className="button button-light button-small" onClick={() => void restoreArticle(article.id)}><RotateCcw size={14}/> Restore</button><button className="button button-danger button-small" onClick={() => { if (window.confirm(`Permanently delete “${article.title}”? This cannot be undone.`)) void permanentlyDeleteArticle(article.id); }}><Trash2 size={14}/> Delete forever</button></div>
    </article>)}</div> : <div className="empty-state"><Trash2 size={28}/><h3>Your trash is empty.</h3><p>When you delete an article, it will appear here so you can restore it later.</p><Link href="/library" className="button button-dark">Back to library</Link></div>}
  </AppShell>;
}
