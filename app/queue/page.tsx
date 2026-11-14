'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight, ListOrdered, ListMinus, MoveUpRight } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useArchive } from '@/components/AppProvider';
import { cleanDisplayText } from '@/lib/format';

export default function QueuePage() {
  const { articles, reorderQueue, removeFromQueue } = useArchive();
  const queued = useMemo(() => articles.filter((article) => article.queue_order != null).sort((a, b) => (a.queue_order ?? 0) - (b.queue_order ?? 0)), [articles]);
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= queued.length) return;
    const ids = queued.map((article) => article.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void reorderQueue(ids);
  };

  return <AppShell title="Reading queue" eyebrow="WHAT'S NEXT">
    <div className="queue-intro"><p>A simple list of articles you want to read next. Add essays from your library and arrange them in the order that interests you.</p><div className="queue-count"><strong>{queued.length.toString().padStart(2, '0')}</strong><span>IN YOUR QUEUE</span></div></div>
    {queued.length ? <div className="queue-list">{queued.map((article, index) => <article className="queue-row" key={article.id}>
      <div className="queue-position">{String(index + 1).padStart(2, '0')}</div>
      <div className="queue-copy"><div className="eyebrow">{article.category} · {article.reading_minutes} MIN READ</div><Link href={`/article/${article.slug}`} className="queue-title">{article.title}<ArrowUpRight size={15}/></Link>{article.subtitle && <p>{cleanDisplayText(article.subtitle)}</p>}</div>
      <div className="queue-actions"><button className="icon-button tiny" title="Move up" disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={16}/></button><button className="icon-button tiny" title="Move down" disabled={index === queued.length - 1} onClick={() => move(index, 1)}><ArrowDown size={16}/></button><button className="icon-button tiny" title="Remove from queue" onClick={() => void removeFromQueue(article.id)}><ListMinus size={16}/></button><Link href={`/article/${article.slug}`} className="button button-light button-small">Read <MoveUpRight size={13}/></Link></div>
    </article>)}</div> : <div className="empty-state"><ListOrdered size={30}/><h3>Your queue is empty.</h3><p>Add articles from My Library using the list-plus icon on an article card.</p><Link href="/library" className="button button-dark">Browse your library <ArrowUpRight size={15}/></Link></div>}
  </AppShell>;
}
