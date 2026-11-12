'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Clock3, Sparkles, TrendingUp } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ArticleCard } from '@/components/ArticleCard';
import { useArchive } from '@/components/AppProvider';

export default function HomePage() {
  const { articles, resources, authMode } = useArchive();
  const latest = [...articles].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  const featured = latest[0];
  const continuing = articles.filter((a) => (a.progress ?? 0) > 0 && (a.progress ?? 0) < 100);
  const readCount = articles.filter((a) => a.reading_status === 'finished').length;
  const topics = new Set(articles.flatMap((a) => [a.category, ...a.topics]));
  return <AppShell eyebrow="YOUR PERSONAL COLLECTION">
    <section className="welcome-hero">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> YOUR PRIVATE READING ROOM</div><h1>Ideas worth<br/><em>spending time with.</em></h1><p>A growing collection of essays, research, books and intellectual rabbit holes. Follow your curiosity wherever it leads.</p><div className="hero-cta"><Link href="/library" className="button button-dark">Explore your library <ArrowRight size={16}/></Link><Link href="/reading-list" className="text-link">Your reading list <ArrowUpRight size={15}/></Link></div></div>
      <div className="hero-art"><div className="hero-art-top"><span>FIELD NOTES / 001</span><span>EST. 2026</span></div><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-orbit orbit-three"/><div className="hero-art-center"><span>THE</span><strong>ARCHIVE</strong><small>COLLECT · CONNECT · UNDERSTAND</small></div><div className="hero-art-bottom"><span>SCIENCE</span><span>HISTORY</span><span>HUMAN NATURE</span></div></div>
    </section>
    <section className="stats-strip">
      <div className="stat-item"><span className="stat-number">{articles.length.toString().padStart(2, '0')}</span><span className="stat-label">Articles collected</span></div>
      <div className="stat-item"><span className="stat-number">{topics.size.toString().padStart(2, '0')}</span><span className="stat-label">Topics explored</span></div>
      <div className="stat-item"><span className="stat-number">{readCount.toString().padStart(2, '0')}</span><span className="stat-label">Articles finished</span></div>
      <div className="stat-item"><span className="stat-number">{resources.length.toString().padStart(2, '0')}</span><span className="stat-label">Saved resources</span></div>
    </section>
    {featured && <section className="featured-section"><div className="section-heading"><div><div className="eyebrow">A PLACE TO START</div><h2>Featured reading</h2></div><Link href="/library" className="text-link">All articles <ArrowUpRight size={14}/></Link></div><Link href={`/article/${featured.slug}`} className="featured-card"><div className="featured-image" style={featured.cover_image ? { backgroundImage: `linear-gradient(90deg,rgba(18,25,21,.2),rgba(18,25,21,.05)),url("${featured.cover_image}")` } : undefined}><span className="featured-image-label">FROM YOUR ARCHIVE</span></div><div className="featured-info"><div className="article-meta"><span>{featured.category}</span><span>·</span><span><Clock3 size={12}/>{featured.reading_minutes} min read</span></div><h2>{featured.title}</h2><p>{featured.subtitle}</p><span className="featured-read">Read the essay <ArrowUpRight size={15}/></span></div></Link></section>}
    {continuing.length > 0 && <section className="content-section"><div className="section-heading"><div><div className="eyebrow">PICK UP WHERE YOU LEFT OFF</div><h2>Continue reading</h2></div></div><div className="article-grid">{continuing.slice(0, 3).map((a) => <ArticleCard key={a.id} article={a}/>)}</div></section>}
    <section className="content-section"><div className="section-heading"><div><div className="eyebrow">RECENTLY ADDED</div><h2>Fresh to the archive</h2></div><Link href="/library" className="text-link">View library <ArrowUpRight size={14}/></Link></div>{latest.length ? <div className="article-grid">{latest.slice(0, 3).map((a) => <ArticleCard key={a.id} article={a}/>)}</div> : <div className="empty-state"><BookOpen size={28}/><h3>Your archive is waiting.</h3><p>Publish your first article from ChatGPT to see it appear here.</p><Link href="/settings" className="button button-dark">Set up publishing <ArrowRight size={15}/></Link></div>}</section>
    <section className="rabbit-hole-banner"><div><div className="eyebrow">FOLLOW YOUR CURIOSITY</div><h2>One good question<br/><em>leads to another.</em></h2><p>Browse the topics you've explored and find the threads that connect them.</p></div><Link href="/topics" className="round-arrow"><ArrowUpRight size={23}/></Link></section>
    {authMode === 'demo' && <div className="demo-notice"><Sparkles size={15}/> You're viewing a local demo. Your changes are saved in this browser until you connect Supabase.</div>}
  </AppShell>;
}
