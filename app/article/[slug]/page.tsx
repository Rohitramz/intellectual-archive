'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, Bookmark, Check, ChevronDown, ChevronUp, Clock3, Heart, Highlighter, List, ListMinus, ListPlus, Moon, Share2, Sun, Trash2, Type } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { MarkdownArticle } from '@/components/MarkdownArticle';
import { cleanDisplayText } from '@/lib/format';
import { ArticleCard } from '@/components/ArticleCard';
import { ArticleCover } from '@/components/ArticleCover';
import { displayCategory } from '@/lib/format';
import { useArchive } from '@/components/AppProvider';

export default function ArticlePage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { articles, resources, addResource, addHighlight, updateProgress, toggleFavorite, setArticleStatus, deleteArticle, highlights, addToQueue, removeFromQueue } = useArchive();
  const article = articles.find((a) => a.slug === params.slug);
  const [summaryOpen, setSummaryOpen] = useState(true);
  const [selectedText, setSelectedText] = useState('');
  const [highlightNote, setHighlightNote] = useState('');
  const [highlightOpen, setHighlightOpen] = useState(false);
  const [savedToast, setSavedToast] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [readerTheme, setReaderTheme] = useState<'paper' | 'warm' | 'night'>('paper');
  const [fontScale, setFontScale] = useState(17);
  const contentRef = useRef<HTMLDivElement>(null);
  const savedHighlights = useMemo(() => article ? highlights.filter((h) => h.article_id === article.id) : [], [article, highlights]);

  useEffect(() => {
    if (!article) return;
    let lastSaved = -1;
    const onScroll = () => {
      const node = contentRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const total = node.scrollHeight;
      const viewport = window.innerHeight;
      const contentTop = rect.top + window.scrollY;
      const scrolled = Math.max(0, window.scrollY - contentTop);
      const range = Math.max(1, total - viewport);
      const percent = Math.min(100, Math.round((scrolled / range) * 100));
      if (Math.abs(percent - lastSaved) >= 5 || percent === 100) { lastSaved = percent; void updateProgress(article.id, percent); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [article?.id, updateProgress]);

  if (!article) return <AppShell eyebrow="READING ROOM"><div className="empty-state"><h3>Article not found.</h3><p>It may have been removed or the link may be incorrect.</p><Link href="/library" className="button button-dark">Back to library</Link></div></AppShell>;

  const handleHighlight = () => {
    const value = window.getSelection()?.toString().trim() ?? '';
    if (!value) { setSavedToast('Select a passage in the article first.'); window.setTimeout(() => setSavedToast(''), 2500); return; }
    setSelectedText(value); setHighlightOpen(true);
  };
  const relatedArticles = articles.filter((candidate) => candidate.id !== article.id).map((candidate) => ({
    article: candidate,
    score: (candidate.category === article.category ? 3 : 0) + candidate.topics.filter((topic) => article.topics.includes(topic)).length,
  })).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map((item) => item.article);
  const downloadMarkdown = () => {
    const summary = article.summary.map((p, i) => `${i + 1}. **${p.title}** — ${p.explanation}`).join('\n');
    const refs = article.references.map((r) => `- ${r.title}${r.url ? ` — ${r.url}` : ''}`).join('\n');
    const markdown = `# ${cleanDisplayText(article.title)}\n\n${cleanDisplayText(article.subtitle)}\n\n${article.content}\n\n## 10-point summary\n\n${summary}\n\n## References\n\n${refs}`;
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${article.slug}.md`; anchor.click(); URL.revokeObjectURL(url);
  };

  return <AppShell eyebrow="READING ROOM">
    <div className="reader-topline"><Link href="/library" className="back-link"><ArrowLeft size={15}/> Back to library</Link><div className="reader-actions"><button className="reader-tool-button" title={`Reading theme: ${readerTheme}`} onClick={() => setReaderTheme((theme) => theme === 'paper' ? 'warm' : theme === 'warm' ? 'night' : 'paper')}>{readerTheme === 'night' ? <Moon size={15}/> : readerTheme === 'warm' ? <Sun size={15}/> : <Type size={15}/>}<span>{readerTheme === 'paper' ? 'Paper' : readerTheme === 'warm' ? 'Warm' : 'Night'}</span></button><button className="reader-tool-button" title="Decrease text size" onClick={() => setFontScale((value) => Math.max(15, value - 1))}>A−</button><button className="reader-tool-button" title="Increase text size" onClick={() => setFontScale((value) => Math.min(22, value + 1))}>A+</button><button className="icon-button" title="Download article as Markdown" onClick={downloadMarkdown}><ArrowDownToLine size={16}/></button><button className={`icon-button ${article.is_favorite ? 'is-favorite' : ''}`} onClick={() => void toggleFavorite(article.id)} title="Favourite"><Heart size={17} fill={article.is_favorite ? 'currentColor' : 'none'}/></button><button className="icon-button" onMouseDown={(e) => e.preventDefault()} onClick={handleHighlight} title="Highlight selected text"><Highlighter size={17}/></button><button className="icon-button" onClick={() => void (article.queue_order != null ? removeFromQueue(article.id) : addToQueue(article.id))} title={article.queue_order != null ? "Remove from reading queue" : "Add to reading queue"}>{article.queue_order != null ? <ListMinus size={16}/> : <ListPlus size={16}/>}</button><button className="icon-button" onClick={async () => { await navigator.clipboard.writeText(window.location.href); setShareCopied(true); window.setTimeout(() => setShareCopied(false), 1800); }} title="Copy article link">{shareCopied ? <Check size={17}/> : <Share2 size={17}/>}</button><button className="icon-button" title="Move article to Trash" onClick={async () => { if (window.confirm(`Move “${article.title}” to Trash? You can restore it later.`)) { await deleteArticle(article.id); router.push('/library'); } }}><Trash2 size={16}/></button></div></div>
    <div className={`reader-layout ${readerTheme}`}>
      <article className="reader-main">
        <header className="reader-header"><div className="eyebrow">{displayCategory(article.category, article.title, article.subtitle ?? '').toUpperCase()} {article.topics.length ? ` / ${article.topics.slice(0, 2).join(' / ').toUpperCase()}` : ''}</div><h1>{cleanDisplayText(article.title)}</h1>{article.subtitle && <p className="reader-deck">{cleanDisplayText(article.subtitle)}</p>}<div className="reader-byline"><span>THE ARCHIVE</span><i/> <span>{new Date(article.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span><i/><span><Clock3 size={13}/>{article.reading_minutes} MIN READ</span></div></header>
        {article.cover_image && <div className="reader-cover"><ArticleCover article={article} variant="hero" /></div>}
        <div className="reader-progress-line"><span style={{ width: `${article.progress ?? 0}%` }}/></div>
        <div ref={contentRef} className="reader-content" style={{ ['--reader-font' as any]: `${fontScale}px` }}><MarkdownArticle content={article.content}/></div>
        <div className="reader-end"><span>END OF ESSAY</span><div/><span>RETURN TO THE WORLD WITH A NEW QUESTION</span></div>
        <div className="reader-completion"><div><strong>Finished reading?</strong><span>Mark this essay as complete in your archive.</span></div><button className="button button-dark" onClick={() => void setArticleStatus(article.id, 'finished')}><Check size={15}/> Mark as read</button></div>
        {savedHighlights.length > 0 && <section className="saved-highlights"><div className="eyebrow">YOUR ANNOTATIONS</div><h3>Passages worth keeping</h3>{savedHighlights.map((h) => <blockquote key={h.id}><p>“{h.quote}”</p>{h.note && <small>{h.note}</small>}</blockquote>)}</section>}
        {relatedArticles.length > 0 && <section className="related-reading"><div className="eyebrow">CONNECTED IDEAS</div><h2>Related in your archive</h2><div className="article-grid related-article-grid">{relatedArticles.map((related) => <ArticleCard key={related.id} article={related} compact/> )}</div></section>}
        {article.references.length > 0 && <section className="article-sources"><div className="eyebrow">SOURCES & REFERENCES</div><h2>Further context</h2><ol>{article.references.map((reference, index) => <li key={`${reference.title}-${index}`}>{reference.url ? <a href={reference.url} target="_blank" rel="noreferrer noopener">{reference.title || reference.url} <ArrowUpRight size={12}/></a> : <span>{reference.title}</span>}</li>)}</ol></section>}
        {article.resources.length > 0 && <section className="related-reading"><div className="eyebrow">GO FURTHER</div><h2>Continue exploring</h2><div className="related-resource-list">{article.resources.map((r, i) => { const alreadySaved = resources.some((saved) => saved.title.toLowerCase() === r.title.toLowerCase() && saved.kind === r.kind); return <div className="related-resource" key={`${r.title}-${i}`}><div><span>{r.kind.toUpperCase()} {r.author ? `· ${r.author}` : ''}</span><strong>{r.title}</strong><p>{r.why_read || r.description}</p></div><button className="button button-light button-small" disabled={alreadySaved} onClick={() => void addResource({ ...r, source_article_id: article.id })}>{alreadySaved ? <Check size={13}/> : <Bookmark size={13}/>} {alreadySaved ? 'Saved' : 'Save'}</button></div>; })}</div></section>}
      </article>
      <aside className="reader-sidebar">
        <div className="summary-card"><button className="summary-head" onClick={() => setSummaryOpen((v) => !v)}><div><span className="eyebrow">THE ESSENCE</span><strong>10 key ideas</strong></div>{summaryOpen ? <ChevronUp size={17}/> : <ChevronDown size={17}/>}</button>{summaryOpen && <div className="summary-points">{article.summary.length ? article.summary.slice(0, 10).map((point, index) => <div className="summary-point" key={index}><span className="summary-number">{String(index + 1).padStart(2, '0')}</span><div><strong>{point.title}</strong><p>{point.explanation}</p></div></div>) : <p className="summary-missing">No 10-point summary was detected in this response. Use the article format prompt in Settings for future articles.</p>}</div>}</div>
        <div className="reader-sidebar-meta"><span>YOUR PROGRESS</span><div className="progress-number">{Math.round(article.progress ?? 0)}<small>%</small></div><div className="progress-track"><span style={{ width: `${article.progress ?? 0}%` }}/></div><span className="progress-caption">{article.reading_status === 'finished' ? 'Completed' : article.reading_status === 'reading' ? 'In progress' : 'Not started'}</span></div>
        <div className="reader-sidebar-links"><span>IN THIS ARTICLE</span><div className="toc-list">{article.content.split('\n').filter((line) => /^#{2,3}\s/.test(line)).slice(0, 8).map((line, i) => <a href={`#section-${i}`} key={i} onClick={(e) => { e.preventDefault(); const headings = contentRef.current?.querySelectorAll('h2, h3'); headings?.[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}><List size={12}/>{line.replace(/^#{2,3}\s/, '')}</a>)}</div></div>
        <div className="sidebar-nudge"><span>FOLLOW THE THREAD</span><p>Good ideas rarely exist in isolation. Save the resources below to keep exploring.</p><Link href="/reading-list">Open reading list <ArrowUpRight size={13}/></Link></div>
      </aside>
    </div>
    {highlightOpen && <div className="modal-backdrop" onClick={() => setHighlightOpen(false)}><div className="modal-card" onClick={(e) => e.stopPropagation()}><div className="eyebrow">KEEP THIS PASSAGE</div><h2>Save a highlight</h2><blockquote className="selection-quote">“{selectedText}”</blockquote><label>Add a note (optional)<textarea value={highlightNote} onChange={(e) => setHighlightNote(e.target.value)} placeholder="Why is this interesting? What does it connect to?" rows={3}/></label><div className="modal-actions"><button className="button button-light" onClick={() => setHighlightOpen(false)}>Cancel</button><button className="button button-dark" onClick={async () => { await addHighlight(article.id, selectedText, highlightNote); setHighlightOpen(false); setHighlightNote(''); setSavedToast('Highlight saved to your notes.'); window.setTimeout(() => setSavedToast(''), 2500); }}><Bookmark size={14}/> Save highlight</button></div></div></div>}
    {savedToast && <div className="toast-message">{savedToast}</div>}
  </AppShell>;
}
