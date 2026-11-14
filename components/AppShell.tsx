'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Compass, Library, ListOrdered, LogOut, Menu, Search, Settings2, Sparkles, Tags, Trash2, X } from 'lucide-react';
import { useArchive } from './AppProvider';
import { AuthGate } from './AuthGate';
import { cleanDisplayText } from '@/lib/format';

const navItems = [
  { href: '/', label: 'Home', icon: Compass },
  { href: '/library', label: 'Essays', icon: Library },
  { href: '/reading-list', label: 'Reading list', icon: Bookmark },
  { href: '/queue', label: 'Queue', icon: ListOrdered },
  { href: '/topics', label: 'Topics', icon: Tags },
  { href: '/trash', label: 'Trash', icon: Trash2 },
  { href: '/settings', label: 'Settings', icon: Settings2 },
];

export function AppShell({ children, title, eyebrow }: { children: React.ReactNode; title?: string; eyebrow?: string }) {
  const pathname = usePathname();
  const { articles, trashedArticles, resources, authMode, email, signOut } = useArchive();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const normalizedQuery = query.trim().toLowerCase();
  const articleResults = useMemo(() => normalizedQuery ? articles.filter((a) => `${a.title} ${a.subtitle ?? ''} ${a.category} ${a.topics.join(' ')} ${a.content}`.toLowerCase().includes(normalizedQuery)).slice(0, 6) : [], [articles, normalizedQuery]);
  const resourceResults = useMemo(() => normalizedQuery ? resources.filter((r) => `${r.title} ${r.author ?? ''} ${r.topic ?? ''} ${r.description ?? ''}`.toLowerCase().includes(normalizedQuery)).slice(0, 6) : [], [resources, normalizedQuery]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        window.setTimeout(() => searchInputRef.current?.focus(), 0);
      }
      if (event.key === 'Escape') { setSearchOpen(false); setQuery(''); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return <AuthGate>
    <div className="app-frame">
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <Link href="/" className="brand" onClick={() => setMobileOpen(false)}>
          <div className="brand-mark">A.</div>
          <div><span className="brand-name">THE ARCHIVE</span><span className="brand-kicker">A PERSONAL READING ROOM</span></div>
        </Link>
        <div className="side-section-label">YOUR SPACE</div>
        <nav className="side-nav">
          {navItems.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(item.href + '/');
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`nav-link ${active ? 'active' : ''}`}><Icon size={17}/><span>{item.label}</span>{item.href === '/library' && <small>{articles.length}</small>}{item.href === '/trash' && <small>{trashedArticles.length}</small>}{item.href === '/queue' && <small>{articles.filter((article) => article.queue_order != null).length}</small>}</Link>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><Sparkles size={16}/><p>A growing collection of ideas, connections and rabbit holes.</p></div>
          <div className="profile-row">
            <div className="avatar">{authMode === 'demo' ? 'D' : (email?.[0] ?? 'R').toUpperCase()}</div>
            <div className="profile-copy"><strong>{authMode === 'demo' ? 'Demo library' : email?.split('@')[0] ?? 'Reader'}</strong><span>{authMode === 'demo' ? 'Local preview' : 'Personal archive'}</span></div>
            {authMode === 'signed-in' && <button className="icon-button subtle" title="Sign out" onClick={() => void signOut()}><LogOut size={15}/></button>}
          </div>
        </div>
      </aside>
      {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)}/>}
      <main className="main-column">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMobileOpen(true)}><Menu size={19}/></button>
          <div className="breadcrumb"><span>THE ARCHIVE</span><span className="crumb-slash">/</span><span>{eyebrow ?? 'YOUR LIBRARY'}</span></div>
          <div className="topbar-actions">
            <button className={`search-trigger ${searchOpen ? 'searching' : ''}`} onClick={() => setSearchOpen((v) => !v)}><Search size={16}/><span>Search your archive</span><kbd>⌘ K</kbd></button>
            <Link href="/settings" className="topbar-avatar" title="Settings">{authMode === 'demo' ? 'D' : (email?.[0] ?? 'R').toUpperCase()}</Link>
          </div>
        </header>
        {searchOpen && <div className="search-overlay"><div className="search-panel"><div className="search-input-wrap"><Search size={19}/><input ref={searchInputRef} autoFocus placeholder="Search articles, books, topics and ideas..." value={query} onChange={(e) => setQuery(e.target.value)}/><button className="icon-button" onClick={() => { setSearchOpen(false); setQuery(''); }}><X size={17}/></button></div>{normalizedQuery && <div className="search-results">{articleResults.map((a) => <Link href={`/article/${a.slug}`} key={`article-${a.id}`} onClick={() => { setSearchOpen(false); setQuery(''); }}><span className="result-category">{a.category}</span><strong>{cleanDisplayText(a.title)}</strong><span className="result-arrow">↗</span></Link>)}{resourceResults.map((r, index) => <a href={r.url || '/reading-list'} key={`resource-${r.id ?? `${r.title}-${index}`}`} target={r.url ? '_blank' : undefined} rel={r.url ? 'noreferrer noopener' : undefined} onClick={() => { setSearchOpen(false); setQuery(''); }}><span className="result-category">{r.kind.toUpperCase()} {r.author ? `· ${r.author}` : ''}</span><strong>{r.title}</strong><span className="result-arrow">↗</span></a>)}{articleResults.length === 0 && resourceResults.length === 0 && <p className="empty-small">No matching articles or resources yet.</p>}</div>}</div><button className="search-backdrop" aria-label="Close search" onClick={() => setSearchOpen(false)}/></div>}
        <div className="page-content">{title && <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1></div></div>}{children}</div>
        <footer className="site-footer"><span>THE INTELLECTUAL ARCHIVE</span><span>Collect ideas. Follow the thread.</span></footer>
      </main>
    </div>
  </AuthGate>;
}
