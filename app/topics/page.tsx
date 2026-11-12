'use client';

import Link from 'next/link';
import { ArrowUpRight, Atom, Brain, Globe2, Landmark, Leaf, Network, Search, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { useArchive } from '@/components/AppProvider';

const icons = [Landmark, Brain, Atom, Globe2, Leaf, Network];
const colors = ['sage', 'sand', 'blue', 'clay', 'sage', 'sand'];
export default function TopicsPage() {
  const { articles } = useArchive();
  const [query, setQuery] = useState('');
  const topics = useMemo(() => {
    const map = new Map<string, Set<string>>();
    articles.forEach((a) => [a.category, ...a.topics].forEach((t) => { if (!map.has(t)) map.set(t, new Set()); map.get(t)!.add(a.id); }));
    return Array.from(map.entries()).map(([name, ids]) => ({ name, count: ids.size, articles: articles.filter((a) => ids.has(a.id)) })).filter((t) => t.name.toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [articles, query]);
  return <AppShell title="Topics & threads" eyebrow="THE BIG PICTURE">
    <div className="topics-intro"><p>Ideas rarely stay inside one discipline. Explore the subjects you've touched and the unexpected connections between them.</p><div className="topic-total"><strong>{topics.length.toString().padStart(2, '0')}</strong><span>SUBJECTS</span></div></div>
    <div className="filter-search topic-search"><Search size={16}/><input placeholder="Find a topic..." value={query} onChange={(e) => setQuery(e.target.value)}/></div>
    {topics.length ? <div className="topic-grid">{topics.map((topic, index) => { const Icon = icons[index % icons.length]; return <Link href={`/library?topic=${encodeURIComponent(topic.name)}`} key={topic.name} className={`topic-card topic-${colors[index % colors.length]}`}><div className="topic-card-top"><span className="topic-icon"><Icon size={20}/></span><span className="topic-count">{String(topic.count).padStart(2, '0')} {topic.count === 1 ? 'ESSAY' : 'ESSAYS'}</span></div><h3>{topic.name}</h3><div className="topic-article-list">{topic.articles.slice(0, 3).map((a) => <span key={a.id}>{a.title}</span>)}</div><div className="topic-card-bottom"><span>Explore this thread</span><ArrowUpRight size={16}/></div></Link>; })}</div> : <div className="empty-state"><Sparkles size={28}/><h3>Your map is taking shape.</h3><p>Publish a few articles and their topics will appear here.</p><Link href="/library" className="button button-dark">Browse articles</Link></div>}
    <div className="topic-footnote"><Network size={16}/><p>As your archive grows, these topics become a map of your intellectual interests—connecting ideas across history, science, economics and human nature.</p></div>
  </AppShell>;
}
