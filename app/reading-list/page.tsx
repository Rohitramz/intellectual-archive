'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, Check, ExternalLink, Plus, Search, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useArchive } from '@/components/AppProvider';
import type { Resource, ReadingStatus, ResourceKind } from '@/lib/types';

export default function ReadingListPage() {
  const { articles, resources, addResource, updateResourceStatus } = useArchive();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [showSuggested, setShowSuggested] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newKind, setNewKind] = useState<ResourceKind>('book');
  const saved = resources;
  const suggestions: Resource[] = articles.flatMap((a) => a.resources.map((r) => ({ ...r, source_article_id: a.id, topic: r.topic ?? a.category })));
  const suggestionKeys = new Set(saved.map((r) => `${r.title.toLowerCase()}|${r.kind}`));
  const unsaved = suggestions.filter((r) => !suggestionKeys.has(`${r.title.toLowerCase()}|${r.kind}`));
  const filtered = useMemo(() => saved.filter((r) => {
    const matchesQuery = `${r.title} ${r.author ?? ''} ${r.topic ?? ''} ${r.description ?? ''}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === 'All' || (filter === 'To read' ? (!r.status || r.status === 'unread') : filter === 'Reading' ? r.status === 'reading' : filter === 'Finished' ? r.status === 'finished' : filter === 'Books' ? r.kind === 'book' : r.kind !== 'book');
    return matchesQuery && matchesFilter;
  }), [saved, query, filter]);
  const mark = (id: string, status: ReadingStatus) => void updateResourceStatus(id, status);
  return <AppShell title="Reading list" eyebrow="THE NEXT CHAPTER">
    <div className="reading-list-intro"><div><p>A considered queue of books, essays and ideas waiting for your attention. Save things that make you curious; come back when you're ready.</p></div><div className="reading-list-count"><strong>{saved.length.toString().padStart(2, '0')}</strong><span>TO EXPLORE</span></div></div>
    <div className="reading-controls"><div className="filter-search"><Search size={16}/><input placeholder="Search your reading list..." value={query} onChange={(e) => setQuery(e.target.value)}/></div><div className="reading-controls-right"><div className="segmented-filters">{['All', 'To read', 'Reading', 'Finished', 'Books', 'Articles'].map((f) => <button key={f} className={filter === f ? 'selected' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div><button className="button button-dark button-small" onClick={() => setAddOpen(true)}><Plus size={14}/> Add resource</button></div></div>
    <div className="reading-list-columns"><section className="reading-list-main"><div className="results-caption"><span>{filtered.length} saved resources</span><span>YOUR QUEUE</span></div>{filtered.length ? filtered.map((r, i) => <article className="resource-row" key={r.id ?? `${r.title}-${i}`}><div className="resource-index">{String(i + 1).padStart(2, '0')}</div><div className="resource-content"><div className="resource-kind">{r.kind.toUpperCase()} {r.author && `· ${r.author}`}</div><h3>{r.title}</h3>{r.description && <p>{r.description}</p>}{r.why_read && <p className="resource-why">{r.why_read}</p>}<div className="resource-tags">{r.topic && <span>{r.topic}</span>}<span className={`status-pill ${r.status ?? 'unread'}`}>{r.status === 'finished' ? 'Finished' : r.status === 'reading' ? 'Reading' : 'To read'}</span></div></div><div className="resource-actions"><select aria-label="Reading status" value={r.status ?? 'unread'} onChange={(e) => r.id && mark(r.id, e.target.value as ReadingStatus)}><option value="unread">To read</option><option value="reading">Reading</option><option value="finished">Finished</option></select>{r.url && <a href={r.url} target="_blank" rel="noreferrer" className="icon-button" title="Open resource"><ExternalLink size={16}/></a>}</div></article>) : <div className="empty-state compact-empty"><BookOpen size={25}/><h3>Your list is clear.</h3><p>Save a recommendation from any article to build your next reading queue.</p></div>}</section>
      <aside className="reading-suggestions"><div className="eyebrow">FROM YOUR ARTICLES</div><h3>Worth exploring next</h3><p>Recommendations extracted from the essays you've saved.</p>{unsaved.slice(0, 5).map((r, i) => <div className="suggestion-row" key={`${r.title}-${i}`}><div><span>{r.kind.toUpperCase()} · {r.topic ?? 'RELATED'}</span><strong>{r.title}</strong><small>{r.author}</small></div><button className="icon-button" title="Add to reading list" onClick={() => void addResource(r)}><Plus size={16}/></button></div>)}{unsaved.length === 0 && <div className="empty-small">No new recommendations to add.</div>}<button className="text-button show-all" onClick={() => setShowSuggested((v) => !v)}>{showSuggested ? 'Hide recommendations' : `See all ${unsaved.length} recommendations`} <ArrowUpRight size={13}/></button>{showSuggested && <div className="all-suggestions">{unsaved.map((r, i) => <div key={`${r.title}-all-${i}`}><strong>{r.title}</strong><button onClick={() => void addResource(r)}>Add</button></div>)}</div>}</aside>
    </div>
    {addOpen && <div className="modal-backdrop" onClick={() => setAddOpen(false)}><div className="modal-card" onClick={(e) => e.stopPropagation()}><div className="modal-heading"><div><div className="eyebrow">YOUR NEXT READ</div><h2>Add to reading list</h2></div><button className="icon-button" aria-label="Close" onClick={() => setAddOpen(false)}><X size={17}/></button></div><form onSubmit={(e) => { e.preventDefault(); if (!newTitle.trim()) return; void addResource({ title: newTitle.trim(), kind: newKind, author: newAuthor.trim() || undefined, url: newUrl.trim() || undefined, topic: newTopic.trim() || undefined, status: 'unread' }); setNewTitle(''); setNewAuthor(''); setNewUrl(''); setNewTopic(''); setNewKind('book'); setAddOpen(false); }}><label>Title<input autoFocus required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Book or article title"/></label><label>Type<select value={newKind} onChange={(e) => setNewKind(e.target.value as ResourceKind)}><option value="book">Book</option><option value="article">Article</option><option value="paper">Research paper</option><option value="course">Course</option><option value="other">Other</option></select></label><label>Author / publisher<input value={newAuthor} onChange={(e) => setNewAuthor(e.target.value)} placeholder="Optional"/></label><label>URL<input type="url" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="https://…"/></label><label>Topic<input value={newTopic} onChange={(e) => setNewTopic(e.target.value)} placeholder="e.g. Evolution"/></label><div className="modal-actions"><button type="button" className="button button-light" onClick={() => setAddOpen(false)}>Cancel</button><button type="submit" className="button button-dark"><Plus size={14}/> Save resource</button></div></form></div></div>}
  </AppShell>;
}
