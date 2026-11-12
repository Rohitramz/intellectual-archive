'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowDownWideNarrow, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ArticleCard } from '@/components/ArticleCard';
import { useArchive } from '@/components/AppProvider';

export default function LibraryPage() {
  const { articles } = useArchive();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All topics');
  const [status, setStatus] = useState('All statuses');
  const [collection, setCollection] = useState('All collections');
  const [sort, setSort] = useState('Newest first');
  const categories = useMemo(() => ['All topics', ...Array.from(new Set(articles.flatMap((a) => [a.category, ...a.topics]))).sort()], [articles]);
  useEffect(() => { const topic = new URLSearchParams(window.location.search).get('topic'); if (topic && categories.includes(topic)) setCategory(topic); }, [categories]);
  const filtered = useMemo(() => {
    let result = articles.filter((a) => `${a.title} ${a.subtitle ?? ''} ${a.category} ${a.topics.join(' ')} ${a.content}`.toLowerCase().includes(query.toLowerCase()));
    if (category !== 'All topics') result = result.filter((a) => a.category === category || a.topics.includes(category));
    if (status !== 'All statuses') result = result.filter((a) => status === 'Favourites' ? a.is_favorite : status === 'Unread' ? a.reading_status === 'unread' : status === 'In progress' ? a.reading_status === 'reading' : a.reading_status === 'finished');
    if (collection !== 'All collections') result = result.filter((a) => (a.collection ?? '') === collection);
    result = [...result].sort((a, b) => sort === 'Oldest first' ? +new Date(a.created_at) - +new Date(b.created_at) : sort === 'Title A–Z' ? a.title.localeCompare(b.title) : +new Date(b.created_at) - +new Date(a.created_at));
    return result;
  }, [articles, query, category, status, collection, sort]);
  return <AppShell title="My library" eyebrow="THE COLLECTION">
    <div className="library-intro"><p>Every essay, question and rabbit hole you've chosen to keep. A personal collection that grows with your curiosity.</p><div className="library-total"><strong>{articles.length.toString().padStart(2, '0')}</strong><span>ESSAYS & IDEAS</span></div></div>
    <div className="filter-bar"><div className="filter-search"><Search size={16}/><input placeholder="Search titles, ideas, topics..." value={query} onChange={(e) => setQuery(e.target.value)}/>{query && <button onClick={() => setQuery('')}>Clear</button>}</div><div className="filter-controls"><label><SlidersHorizontal size={14}/><select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label><label><select value={status} onChange={(e) => setStatus(e.target.value)}><option>All statuses</option><option>Unread</option><option>In progress</option><option>Finished</option><option>Favourites</option></select></label><label><select value={collection} onChange={(e) => setCollection(e.target.value)}><option>All collections</option>{Array.from(new Set(articles.map((a) => a.collection).filter((c): c is string => Boolean(c)))).sort().map((c) => <option key={c}>{c}</option>)}</select></label><label><ArrowDownWideNarrow size={14}/><select value={sort} onChange={(e) => setSort(e.target.value)}><option>Newest first</option><option>Oldest first</option><option>Title A–Z</option></select></label></div></div>
    <div className="results-caption"><span>{filtered.length} {filtered.length === 1 ? 'article' : 'articles'}</span><span>YOUR PERSONAL COLLECTION</span></div>
    {filtered.length ? <div className="article-grid">{filtered.map((a) => <ArticleCard key={a.id} article={a}/>)}</div> : <div className="empty-state"><Sparkles size={28}/><h3>No articles found.</h3><p>Try a different search or clear your filters.</p><button className="button button-light" onClick={() => { setQuery(''); setCategory('All topics'); setStatus('All statuses'); setCollection('All collections'); }}>Clear filters</button></div>}
  </AppShell>;
}
