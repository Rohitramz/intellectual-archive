'use client';

import { useState } from 'react';
import { BookOpen, LoaderCircle, LockKeyhole } from 'lucide-react';
import { useArchive } from './AppProvider';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { authMode, loading, signIn } = useArchive();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (loading || authMode === 'loading') return <div className="loading-screen"><div className="loading-brand">A.</div><span>Opening your reading room…</span></div>;
  if (authMode === 'signed-out') return <div className="auth-screen"><div className="auth-card"><div className="brand-mark auth-mark">A.</div><div className="eyebrow">YOUR PRIVATE READING ROOM</div><h1>Welcome back.</h1><p>Sign in to access your personal collection of ideas and essays.</p><form onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(''); try { await signIn(email, password); } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Authentication failed.'); } finally { setBusy(false); } }}><label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com"/></label><label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} placeholder="Your password"/></label>{error && <div className="form-error">{error}</div>}<button className="button button-dark full-button" disabled={busy}>{busy ? <LoaderCircle size={17} className="spin"/> : <LockKeyhole size={16}/>} Sign in</button></form><div className="auth-foot"><BookOpen size={14}/> Private access · Signups are disabled</div></div></div>;
  return <>{children}</>;
}
