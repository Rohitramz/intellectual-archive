'use client';

import Link from 'next/link';
import { ArrowUpRight, Clock3, FolderInput, Heart, ListPlus, ListMinus, Trash2 } from 'lucide-react';
import type { Article } from '@/lib/types';
import { useArchive } from './AppProvider';

export function ArticleCard({ article, compact = false }: { article: Article; compact?: boolean }) {
  const { toggleFavorite, moveToTrash, moveArticleToCollection, addToQueue, removeFromQueue } = useArchive();
  const move = () => { const name = window.prompt('Move to which collection? Enter a name, or leave blank to remove from a collection.', article.collection ?? ''); if (name !== null) void moveArticleToCollection(article.id, name.trim() || null); };
  const trash = () => { if (window.confirm(`Move “${article.title}” to Trash? You can restore it later.`)) void moveToTrash(article.id); };
  return <article className={`article-card ${compact ? 'compact-card' : ''}`}>
    <Link href={`/article/${article.slug}`} className="article-cover-link">
      <div className="article-cover" style={article.cover_image ? { backgroundImage: `linear-gradient(180deg, rgba(16,22,18,.04), rgba(16,22,18,.12)), url("${article.cover_image}")` } : undefined}>
        {!article.cover_image && <div className="cover-monogram">A.</div>}
        <span className="cover-category">{article.category}</span>
      </div>
    </Link>
    <div className="article-card-body">
      <div className="article-meta"><span>{new Date(article.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span><span>·</span><span><Clock3 size={12}/>{article.reading_minutes} min</span></div>
      <Link href={`/article/${article.slug}`} className="article-card-title"><h3>{article.title}</h3><ArrowUpRight size={17}/></Link>
      {article.subtitle && <p className="article-excerpt">{article.subtitle}</p>}
      {article.collection && <span className="collection-chip">{article.collection}</span>}
      {article.progress !== undefined && article.progress > 0 && article.progress < 100 && <div className="card-progress"><span style={{ width: `${article.progress}%` }}/></div>}
      <div className="article-card-foot"><span className={`status-pill ${article.reading_status ?? 'unread'}`}>{article.reading_status === 'finished' ? 'Finished' : article.reading_status === 'reading' ? 'In progress' : 'Unread'}</span><div className="card-actions"><button className={`icon-button tiny ${article.is_favorite ? 'is-favorite' : ''}`} title={article.is_favorite ? 'Remove favourite' : 'Add favourite'} onClick={() => void toggleFavorite(article.id)}><Heart size={15} fill={article.is_favorite ? 'currentColor' : 'none'}/></button><button className="icon-button tiny" title="Move to collection" onClick={move}><FolderInput size={15}/></button><button className="icon-button tiny" title={article.queue_order != null ? "Remove from queue" : "Add to queue"} onClick={() => void (article.queue_order != null ? removeFromQueue(article.id) : addToQueue(article.id))}>{article.queue_order != null ? <ListMinus size={15}/> : <ListPlus size={15}/>}</button><button className="icon-button tiny" title="Move to Trash" onClick={trash}><Trash2 size={15}/></button><Link href={`/article/${article.slug}`} className="read-link">Read article <ArrowUpRight size={13}/></Link></div></div>
    </div>
  </article>;
}
