'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Bookmark, Clock3, Compass, Layers3, Lightbulb, TrendingUp } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ArticleCard } from '@/components/ArticleCard';
import { ArticleCover } from '@/components/ArticleCover';
import { useArchive } from '@/components/AppProvider';
import { cleanDisplayText, displayCategory } from '@/lib/format';

const categoryDefinitions = [
  { name: 'Evolution & Life', icon: '◉', terms: ['evolution','biology','gene','genes','natural selection','life','animal','species','darwin'] },
  { name: 'Civilisation & History', icon: '⌂', terms: ['history','civilisation','civilization','rome','roman','empire','ancient','medieval','war','society'] },
  { name: 'Geopolitics & Power', icon: '◎', terms: ['geopolitics','power','state','nation','international','politics','border','china','india','america'] },
  { name: 'Human Nature', icon: '◌', terms: ['human nature','psychology','consciousness','mind','behaviour','behavior','choice','belief','emotion','cognition'] },
  { name: 'Economics', icon: '↗', terms: ['econom','market','incentive','capitalism','trade','money','price','oil','wealth','finance'] },
  { name: 'Technology & Future', icon: '⌘', terms: ['technology','artificial intelligence','computer','internet','innovation','future','machine','digital'] },
  { name: 'Science & Cosmos', icon: '✳', terms: ['science','physics','universe','cosmos','space','astronomy','quantum','planet','cosmology'] },
  { name: 'Religion & Belief', icon: '✧', terms: ['religion','god','faith','theology','mythology','belief'] },
  { name: 'Language & Culture', icon: '文', terms: ['language','linguistics','words','culture','communication'] },
  { name: 'Geography & Earth', icon: '⌁', terms: ['geography','climate','earth','geology','river','mountain','continent','plate tectonic','environment'] },
];

function categoryFor(article: { category: string; topics: string[]; title: string; subtitle?: string | null }) {
  return displayCategory(article.category, article.title, article.subtitle ?? '');
}

export default function HomePage() {
  const { articles, resources, authMode, email } = useArchive();
  const latest = [...articles].filter((a) => !a.deleted_at).sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  const featured = latest.find((a) => a.cover_image) ?? latest[0];
  const continuing = latest.filter((a) => (a.progress ?? 0) > 0 && (a.progress ?? 0) < 100);
  const readCount = latest.filter((a) => a.reading_status === 'finished').length;
  const savedCollections = new Set(latest.map((article) => article.collection).filter(Boolean));
  const collectionCount = savedCollections.size || new Set(latest.map((article) => categoryFor(article))).size;
  const firstName = email?.split('@')[0]?.split(/[._-]/)[0];
  const averageProgress = continuing.length ? Math.round(continuing.reduce((sum, article) => sum + (article.progress ?? 0), 0) / continuing.length) : 0;
  const categoryTiles = categoryDefinitions.map((category) => {
    const matching = latest.filter((article) => categoryFor(article) === category.name);
    return { ...category, count: matching.length, image: matching.find((article) => article.cover_image)?.cover_image };
  }).filter((category) => category.count > 0).sort((a, b) => b.count - a.count).slice(0, 5);

  return <AppShell eyebrow="YOUR PERSONAL LIBRARY">
    <section className="dash-welcome">
      <div><div className="eyebrow">YOUR IDEAS, ALL IN ONE PLACE</div><h1>Welcome back{firstName ? `, ${firstName.charAt(0).toUpperCase()}${firstName.slice(1)}` : ''}.</h1><p>Essays, ideas and mental models for a deeper understanding of the world.</p></div>
      <div className="dash-welcome-mark"><span>THE</span><strong>ARCHIVE</strong><small>COLLECT · CONNECT · UNDERSTAND</small></div>
    </section>
    <button type="button" className="dash-search-hint" onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true }))}><Compass size={16}/><span>Search essays, ideas, collections, or topics</span><kbd>⌘ K</kbd></button>

    <section className="dashboard-top-grid">
      <div className="dashboard-featured-wrap">
        {featured ? <Link href={`/article/${featured.slug}`} className="dashboard-featured">
          <ArticleCover article={featured} variant="hero" />
          <div className="dashboard-featured-copy"><span className="feature-tag"><TrendingUp size={11}/> FEATURED ESSAY</span><h2>{cleanDisplayText(featured.title)}</h2><p>{cleanDisplayText(featured.subtitle) || 'A new thread to follow through the archive.'}</p><div className="feature-bottom"><span className="feature-read">Read now <ArrowRight size={15}/></span><span><Clock3 size={13}/> {featured.reading_minutes} min read</span></div></div>
        </Link> : <div className="dashboard-featured dashboard-featured-empty"><div><span className="feature-tag">YOUR READING ROOM</span><h2>Make room for a new idea.</h2><p>Publish your first long-form essay from ChatGPT and it will appear here.</p><Link href="/settings" className="feature-read">Set up publishing <ArrowRight size={15}/></Link></div></div>}
      </div>
      <aside className="dashboard-stats-card">
        <div className="stats-card-heading"><h2>Your Archive</h2><span className="stats-orbit">✳</span></div>
        <div className="stats-list">
          <div><BookOpen/><strong>{latest.length}</strong><span>Essays</span></div>
          <div><Layers3/><strong>{collectionCount}</strong><span>Collections</span></div>
          <div><Bookmark/><strong>{resources.length}</strong><span>Saved resources</span></div>
        </div>
        <div className="dash-progress-heading"><strong>Reading progress</strong><span>{continuing.length ? `${continuing.length} active` : 'Start reading'}</span></div>
        <div className="dash-progress-track"><span style={{ width: `${averageProgress}%` }}/></div>
        <div className="dash-progress-foot"><span>{readCount} essays finished</span><strong>{averageProgress}%</strong></div>
      </aside>
    </section>

    {categoryTiles.length > 0 && <section className="dashboard-section dashboard-collections"><div className="dashboard-section-heading"><div><span className="eyebrow">FOLLOW YOUR CURIOSITY</span><h2>Explore your collections</h2></div><Link href="/topics" className="dashboard-view-link">View all <ArrowUpRight size={14}/></Link></div><div className="dashboard-category-grid">{categoryTiles.map((category) => <Link href={`/topics`} className="dashboard-category-tile" key={category.name}><div className="category-tile-image" style={category.image ? { backgroundImage: `linear-gradient(180deg,rgba(8,22,35,.04),rgba(8,22,35,.72)),url("${category.image}")` } : undefined}><span>{category.icon}</span></div><div className="category-tile-copy"><strong>{category.name}</strong><small>{category.count} {category.count === 1 ? 'essay' : 'essays'}</small></div></Link>)}</div></section>}

    <section className="dashboard-lower-grid">
      <div className="dashboard-section dashboard-recent"><div className="dashboard-section-heading"><div><span className="eyebrow">NEW IDEAS TO EXPLORE</span><h2>Recent essays</h2></div><Link href="/library" className="dashboard-view-link">View library <ArrowUpRight size={14}/></Link></div>{latest.length ? <div className="dashboard-recent-list">{latest.filter((article) => article.id !== featured?.id).slice(0, 5).map((article) => <ArticleCard key={article.id} article={article} compact/>)}{latest.length === 1 && <ArticleCard article={latest[0]} compact/>}</div> : <div className="dashboard-empty"><BookOpen size={24}/><h3>Your archive is waiting.</h3><p>Publish your first article from ChatGPT to see it appear here.</p><Link href="/settings">Configure publishing <ArrowRight size={14}/></Link></div>}</div>
      <aside className="dashboard-side-column">
        {continuing.length > 0 && <section className="continue-card"><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h3>{continuing[0].title}</h3><div className="continue-progress"><span style={{ width: `${continuing[0].progress ?? 0}%` }}/></div><div className="continue-meta"><span>{continuing[0].progress}% complete</span><Link href={`/article/${continuing[0].slug}`}>Continue <ArrowUpRight size={13}/></Link></div></section>}
        <section className="recently-added-card"><div className="dashboard-section-heading"><div><span className="eyebrow">YOUR READING ROOM</span><h2>Recently added</h2></div></div>{latest.slice(0, 4).map((article) => <Link href={`/article/${article.slug}`} className="recent-mini" key={article.id}><ArticleCover article={article} variant="mini"/><span><strong>{cleanDisplayText(article.title)}</strong><small>{article.reading_minutes} min read</small></span></Link>)}</section>
        <Link href="/reading-list" className="reading-list-promo"><div><Lightbulb size={17}/><span>Ideas for later</span></div><strong>Your reading list</strong><ArrowUpRight size={17}/></Link>
      </aside>
    </section>
    {authMode === 'demo' && <div className="demo-notice"><span>✳</span> You're viewing a local demo. Your changes are saved in this browser until you connect Supabase.</div>}
  </AppShell>;
}
