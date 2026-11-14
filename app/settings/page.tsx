'use client';

import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Download, ExternalLink, KeyRound, Laptop, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useArchive } from '@/components/AppProvider';

export default function SettingsPage() {
  const { authMode, email, articles, trashedArticles, resources, highlights } = useArchive();
  const [copied, setCopied] = useState(false);
  const exportBackup = () => {
    const backup = { application: 'The Intellectual Archive', schema_version: 3, exported_at: new Date().toISOString(), articles, trashedArticles, resources, highlights };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `intellectual-archive-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
  };
  const prompt = `Write a polished, intellectually ambitious long-form article for my personal Intellectual Archive. It should read like a chapter from an excellent popular non-fiction book: explanatory, information-dense, accessible, rich in memorable examples, and carefully sourced. Avoid filler, generic motivational language, and disconnected fact lists.

REQUIRED HEADER — follow exactly:
# Article title without bold markers
*One-sentence subtitle describing the central question or argument.*
**Category:** Choose one: Evolution & Life; Civilisation & History; Geopolitics & Power; Human Nature; Economics; Technology & Future; Science & Cosmos; Geography & Earth; Religion & Belief; Language & Culture; Ideas & Philosophy.
**Topics:** Three to six concise comma-separated topics.

IMPORTANT: The title must be a single H1 and must NOT be wrapped in ** or __. Do not add a Title: label, quotation marks, decorative banner, image URL, logo, or commentary outside the article. Use descriptive H2 headings. The Archive extension selects a high-resolution response image when available; the website provides a designed fallback when not.

Write a coherent 2,000–3,500-word essay when the subject warrants it. Explain causal mechanisms, use concrete historical/scientific/economic examples, present meaningful counterarguments and uncertainty, and cite credible sources. Never invent quotations, statistics, references or URLs.

## 10-point summary
Provide exactly ten numbered points, each with a bold concise takeaway and explanation.

## Further reading: Books
Recommend 3–5 real books with authors and a concise reason to read each.

## Further reading: Articles
Recommend 3–5 real long-form articles with publisher/author and direct URLs only when verified.

## References
List the sources actually used, distinct from further-reading recommendations. Before responding, check that the title is clean, category and topics are present, headings use H2, and no source details are fabricated.`;
  return <AppShell title="Settings & publishing" eyebrow="YOUR ARCHIVE">
    <div className="settings-intro"><p>Manage your reading room and connect ChatGPT to your archive. The setup is designed to use your existing ChatGPT account—not paid AI API calls.</p></div>
    <div className="settings-grid">
      <section className="settings-card account-card"><div className="settings-card-heading"><span className="settings-icon"><ShieldCheck size={18}/></span><div><div className="eyebrow">ACCOUNT</div><h3>Your private archive</h3></div></div><div className="settings-detail-row"><span>Connection</span><strong className={authMode === 'demo' ? 'warning-text' : 'success-text'}>{authMode === 'demo' ? 'Local demo mode' : 'Supabase connected'}</strong></div><div className="settings-detail-row"><span>Signed in as</span><strong>{email ?? 'Not connected'}</strong></div><div className="settings-detail-row"><span>Articles stored</span><strong>{articles.length}</strong></div><p className="settings-help">In demo mode, changes live in this browser's local storage. Connect Supabase to make your collection available across devices.</p></section>
      <section className="settings-card publisher-card"><div className="settings-card-heading"><span className="settings-icon"><Laptop size={18}/></span><div><div className="eyebrow">CHATGPT CONNECTION</div><h3>Publish from ChatGPT</h3></div><span className="status-pill unread">Desktop Chrome</span></div><p>Install the included browser extension. It adds a <strong>Publish to Archive</strong> button to each ChatGPT assistant response. Choose the article response you want to save; the extension sends it directly to your private website.</p><div className="setup-steps"><div><b>01</b><span>Deploy the website to Vercel and connect Supabase.</span></div><div><b>02</b><span>Set the server-side publishing token in Vercel environment variables.</span></div><div><b>03</b><span>Install the extension from the project's <code>extension/</code> folder using Chrome Developer Mode → Load unpacked.</span></div><div><b>04</b><span>Open the extension's Options and enter your website URL and the same publishing token.</span></div></div><a className="text-link" href="https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked" target="_blank" rel="noreferrer">Chrome extension installation guide <ExternalLink size={13}/></a></section>
      <section className="settings-card prompt-card"><div className="settings-card-heading"><span className="settings-icon"><KeyRound size={18}/></span><div><div className="eyebrow">ARTICLE FORMAT</div><h3>Use this prompt for consistent imports</h3></div></div><p>ChatGPT can write articles in any format, but this structure lets the publisher extract the title, 10-point summary and reading list cleanly.</p><pre className="prompt-preview">{prompt}</pre><button className="button button-dark" onClick={async () => { await navigator.clipboard.writeText(prompt); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }}>{copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? 'Copied prompt' : 'Copy article format prompt'}</button></section>
      <section className="settings-card privacy-card"><div className="settings-card-heading"><span className="settings-icon"><ShieldCheck size={18}/></span><div><div className="eyebrow">PRIVACY & BACKUP</div><h3>Your data stays yours</h3></div></div><ul><li>The browser extension only sends a response when you click Publish.</li><li>The publishing token is stored in the extension's local Chrome storage and server environment—not in public source code.</li><li>Supabase Row Level Security restricts library data to your signed-in account.</li><li>You can download a complete JSON backup of your articles, reading list and highlights below.</li></ul><button className="button button-light" onClick={exportBackup}><Download size={15}/> Download archive backup</button></section>
    </div>
    <div className="settings-callout"><Download size={18}/><div><strong>Project handoff files</strong><p>The complete source, extension, SQL schema and setup walkthrough are included in the project package.</p></div><a href="/setup" target="_blank">Setup notes <ArrowUpRight size={13}/></a></div>
  </AppShell>;
}
