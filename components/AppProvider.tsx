'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Article, Highlight, Resource, ReadingStatus } from '@/lib/types';
import { demoArticles, demoResources } from '@/lib/demo-data';
import { getSupabase } from '@/lib/supabase';

type AuthMode = 'loading' | 'demo' | 'signed-out' | 'signed-in';
interface ArchiveContextValue {
  articles: Article[];
  trashedArticles: Article[];
  resources: Resource[];
  highlights: Highlight[];
  authMode: AuthMode;
  email: string | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProgress: (articleId: string, progress: number) => Promise<void>;
  toggleFavorite: (articleId: string) => Promise<void>;
  setArticleStatus: (articleId: string, status: ReadingStatus) => Promise<void>;
  addResource: (resource: Resource) => Promise<void>;
  updateResourceStatus: (resourceId: string, status: ReadingStatus) => Promise<void>;
  addHighlight: (articleId: string, quote: string, note?: string) => Promise<void>;
  deleteArticle: (articleId: string) => Promise<void>;
  moveToTrash: (articleId: string) => Promise<void>;
  restoreArticle: (articleId: string) => Promise<void>;
  permanentlyDeleteArticle: (articleId: string) => Promise<void>;
  moveArticleToCollection: (articleId: string, collection: string | null) => Promise<void>;
  addToQueue: (articleId: string) => Promise<void>;
  removeFromQueue: (articleId: string) => Promise<void>;
  reorderQueue: (articleIds: string[]) => Promise<void>;
}

const ArchiveContext = createContext<ArchiveContextValue | null>(null);
const STORAGE_KEY = 'intellectual-archive-demo-v1';

function safeJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [trashedArticles, setTrashedArticles] = useState<Article[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [authMode, setAuthMode] = useState<AuthMode>('loading');
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = getSupabase();

  const refresh = useCallback(async () => {
    setError(null);
    if (!supabase) {
      const saved = safeJson<{ articles: Article[]; trashedArticles?: Article[]; resources: Resource[]; highlights: Highlight[] }>(
        typeof window === 'undefined' ? null : window.localStorage.getItem(STORAGE_KEY),
        { articles: demoArticles, trashedArticles: [], resources: demoResources, highlights: [] }
      );
      let importedArticles: Article[] = [];
      let importedResources: Resource[] = [];
      if (typeof window !== 'undefined') {
        try {
          const response = await fetch('/api/demo/articles', { cache: 'no-store' });
          if (response.ok) {
            const imported = await response.json();
            importedArticles = Array.isArray(imported.articles) ? imported.articles : [];
            importedResources = Array.isArray(imported.resources) ? imported.resources : [];
          }
        } catch {
          // Local demo reading remains available even if the development API is offline.
        }
      }
      const articleMap = new Map<string, Article>();
      importedArticles.forEach((article) => articleMap.set(article.id, article));
      saved.articles.forEach((article) => articleMap.set(article.id, article));
      (saved.trashedArticles ?? []).forEach((article) => articleMap.set(article.id, article));
      const resourceMap = new Map<string, Resource>();
      importedResources.forEach((resource) => resourceMap.set(resource.id ?? `${resource.title}|${resource.kind}`, resource));
      saved.resources.forEach((resource) => resourceMap.set(resource.id ?? `${resource.title}|${resource.kind}`, resource));
      const allArticles = Array.from(articleMap.values()).sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
      setArticles(allArticles.filter((article) => !article.deleted_at));
      setTrashedArticles(allArticles.filter((article) => Boolean(article.deleted_at)));
      setResources(Array.from(resourceMap.values()));
      setHighlights(saved.highlights);
      setAuthMode('demo');
      setEmail('Local demo library');
      setLoading(false);
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) {
      setArticles([]); setTrashedArticles([]); setResources([]); setHighlights([]);
      setAuthMode('signed-out'); setEmail(null); setLoading(false);
      return;
    }
    setAuthMode('signed-in'); setEmail(user.email ?? null);
    const [articleResult, stateResult, resourceResult, highlightResult] = await Promise.all([
      supabase.from('articles').select('*').order('created_at', { ascending: false }),
      supabase.from('reading_state').select('*'),
      supabase.from('reading_list_items').select('*').order('created_at', { ascending: false }),
      supabase.from('highlights').select('*').order('created_at', { ascending: false }),
    ]);
    if (articleResult.error) setError(articleResult.error.message);
    const stateByArticle = new Map<string, { progress: number; status: ReadingStatus }>();
    (stateResult.data ?? []).forEach((row: any) => stateByArticle.set(row.article_id, { progress: row.progress ?? 0, status: row.status ?? 'unread' }));
    const mapped: Article[] = (articleResult.data ?? []).map((row: any) => ({
      ...row,
      topics: row.topics ?? [], summary: row.summary ?? [], resources: row.resources ?? [], references: row.source_references ?? [],
      is_favorite: row.is_favorite ?? false, queue_order: row.queue_order ?? null,
      progress: stateByArticle.get(row.id)?.progress ?? 0,
      reading_status: stateByArticle.get(row.id)?.status ?? 'unread',
    }));
    setArticles(mapped.filter((article) => !article.deleted_at));
    setTrashedArticles(mapped.filter((article) => Boolean(article.deleted_at)));
    setResources((resourceResult.data ?? []).map((r: any) => ({
      id: r.id, title: r.title, kind: r.resource_type, author: r.author, description: r.description,
      why_read: r.why_read, url: r.url, topic: r.topic, status: r.status, source_article_id: r.source_article_id,
    })));
    setHighlights((highlightResult.data ?? []).map((h: any) => ({ id: h.id, article_id: h.article_id, quote: h.quote, note: h.note, created_at: h.created_at })));
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleFocus = () => { void refresh(); };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refresh]);

  useEffect(() => {
    if (authMode !== 'demo' || typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ articles, trashedArticles, resources, highlights }));
  }, [articles, trashedArticles, resources, highlights, authMode]);

  const signIn = useCallback(async (userEmail: string, password: string) => {
    if (!supabase) return;
    setError(null);
    const { error: authError } = await supabase.auth.signInWithPassword({ email: userEmail, password });
    if (authError) throw authError;
    await refresh();
  }, [supabase, refresh]);

  const signUp = useCallback(async (userEmail: string, password: string) => {
    if (!supabase) return;
    setError(null);
    const { error: authError } = await supabase.auth.signUp({ email: userEmail, password });
    if (authError) throw authError;
    await refresh();
  }, [supabase, refresh]);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    await refresh();
  }, [supabase, refresh]);

  const updateProgress = useCallback(async (articleId: string, progress: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    const status: ReadingStatus = clamped >= 95 ? 'finished' : clamped > 0 ? 'reading' : 'unread';
    setArticles((current) => current.map((a) => a.id === articleId ? { ...a, progress: clamped, reading_status: status } : a));
    if (supabase && authMode === 'signed-in') {
      const { data } = await supabase.auth.getUser();
      if (data.user) await supabase.from('reading_state').upsert({ user_id: data.user.id, article_id: articleId, progress: clamped, status, updated_at: new Date().toISOString() }, { onConflict: 'user_id,article_id' });
    }
  }, [supabase, authMode]);

  const setArticleStatus = useCallback(async (articleId: string, status: ReadingStatus) => {
    const progress = status === 'finished' ? 100 : status === 'reading' ? 1 : 0;
    setArticles((current) => current.map((a) => a.id === articleId ? { ...a, progress, reading_status: status } : a));
    if (supabase && authMode === 'signed-in') {
      const { data } = await supabase.auth.getUser();
      if (data.user) await supabase.from('reading_state').upsert({ user_id: data.user.id, article_id: articleId, progress, status, updated_at: new Date().toISOString() }, { onConflict: 'user_id,article_id' });
    }
  }, [supabase, authMode]);

  const toggleFavorite = useCallback(async (articleId: string) => {
    const article = articles.find((a) => a.id === articleId);
    if (!article) return;
    const value = !article.is_favorite;
    setArticles((current) => current.map((a) => a.id === articleId ? { ...a, is_favorite: value } : a));
    if (supabase && authMode === 'signed-in') await supabase.from('articles').update({ is_favorite: value }).eq('id', articleId);
  }, [articles, supabase, authMode]);

  const addResource = useCallback(async (resource: Resource) => {
    const local = { ...resource, id: resource.id ?? `resource-${Date.now()}`, status: resource.status ?? 'unread' as ReadingStatus };
    setResources((current) => [local, ...current]);
    if (supabase && authMode === 'signed-in') {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        const { data: saved, error: saveError } = await supabase.from('reading_list_items').insert({
          user_id: data.user.id, title: resource.title, resource_type: resource.kind, author: resource.author,
          description: resource.description, why_read: resource.why_read, url: resource.url, topic: resource.topic,
          status: resource.status ?? 'unread', source_article_id: resource.source_article_id ?? null,
        }).select().single();
        if (!saveError && saved) setResources((current) => current.map((r) => r.id === local.id ? { ...r, id: saved.id } : r));
        if (saveError) setError(saveError.message);
      }
    }
  }, [supabase, authMode]);

  const updateResourceStatus = useCallback(async (resourceId: string, status: ReadingStatus) => {
    setResources((current) => current.map((r) => r.id === resourceId ? { ...r, status } : r));
    if (supabase && authMode === 'signed-in') await supabase.from('reading_list_items').update({ status }).eq('id', resourceId);
  }, [supabase, authMode]);

  const addHighlight = useCallback(async (articleId: string, quote: string, note?: string) => {
    const item: Highlight = { id: `highlight-${Date.now()}`, article_id: articleId, quote, note, created_at: new Date().toISOString() };
    setHighlights((current) => [item, ...current]);
    if (supabase && authMode === 'signed-in') {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        const { data: saved, error: saveError } = await supabase.from('highlights').insert({ user_id: data.user.id, article_id: articleId, quote, note }).select().single();
        if (saveError) setError(saveError.message);
        else if (saved) setHighlights((current) => current.map((h) => h.id === item.id ? { ...h, id: saved.id } : h));
      }
    }
  }, [supabase, authMode]);

  const moveToTrash = useCallback(async (articleId: string) => {
    const article = articles.find((item) => item.id === articleId);
    if (!article) return;
    const deleted = { ...article, deleted_at: new Date().toISOString(), queue_order: null };
    setArticles((current) => current.filter((item) => item.id !== articleId));
    setTrashedArticles((current) => [deleted, ...current]);
    if (supabase && authMode === 'signed-in') {
      const { error: updateError } = await supabase.from('articles').update({ deleted_at: deleted.deleted_at, queue_order: null }).eq('id', articleId);
      if (updateError) { setError(updateError.message); await refresh(); }
    } else if (authMode === 'demo') {
      try { await fetch('/api/demo/articles', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: articleId, action: 'trash' }) }); }
      catch { setError('Could not sync the article to the local archive file.'); }
    }
  }, [articles, supabase, authMode, refresh]);

  const restoreArticle = useCallback(async (articleId: string) => {
    const article = trashedArticles.find((item) => item.id === articleId);
    if (!article) return;
    const restored = { ...article, deleted_at: null };
    setTrashedArticles((current) => current.filter((item) => item.id !== articleId));
    setArticles((current) => [restored, ...current]);
    if (supabase && authMode === 'signed-in') {
      const { error: updateError } = await supabase.from('articles').update({ deleted_at: null }).eq('id', articleId);
      if (updateError) { setError(updateError.message); await refresh(); }
    } else if (authMode === 'demo') {
      try { await fetch('/api/demo/articles', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: articleId, action: 'restore' }) }); }
      catch { setError('Could not restore the article in local storage.'); }
    }
  }, [trashedArticles, supabase, authMode, refresh]);

  const permanentlyDeleteArticle = useCallback(async (articleId: string) => {
    setTrashedArticles((current) => current.filter((item) => item.id !== articleId));
    setResources((current) => current.filter((resource) => resource.source_article_id !== articleId));
    setHighlights((current) => current.filter((highlight) => highlight.article_id !== articleId));
    if (supabase && authMode === 'signed-in') {
      const { error: deleteError } = await supabase.from('articles').delete().eq('id', articleId);
      if (deleteError) { setError(deleteError.message); await refresh(); }
    } else if (authMode === 'demo') {
      try { await fetch('/api/demo/articles', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: articleId }) }); }
      catch { setError('Could not permanently delete the local article.'); }
    }
  }, [supabase, authMode, refresh]);

  const moveArticleToCollection = useCallback(async (articleId: string, collection: string | null) => {
    setArticles((current) => current.map((article) => article.id === articleId ? { ...article, collection } : article));
    if (supabase && authMode === 'signed-in') {
      const { error: updateError } = await supabase.from('articles').update({ collection }).eq('id', articleId);
      if (updateError) setError(updateError.message);
    } else if (authMode === 'demo') {
      try { await fetch('/api/demo/articles', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: articleId, action: 'move', collection }) }); }
      catch { setError('Could not save the collection change.'); }
    }
  }, [supabase, authMode]);

  const reorderQueue = useCallback(async (articleIds: string[]) => {
    const positions = new Map<string, number>(articleIds.map((id, index) => [id, index + 1] as const));
    setArticles((current) => current.map((article) => ({
      ...article,
      queue_order: positions.has(article.id) ? positions.get(article.id)! : null,
    })));
    if (supabase && authMode === 'signed-in') {
      const updates = articleIds.map((id, index) => supabase.from('articles').update({ queue_order: index + 1 }).eq('id', id));
      const removals = articles.filter((article) => article.queue_order != null && !positions.has(article.id)).map((article) => supabase.from('articles').update({ queue_order: null }).eq('id', article.id));
      const results = await Promise.all([...updates, ...removals]);
      const failed = results.find((result) => result.error);
      if (failed?.error) { setError(failed.error.message); await refresh(); }
    }
  }, [supabase, authMode, articles, refresh]);

  const addToQueue = useCallback(async (articleId: string) => {
    const current = articles.filter((article) => article.queue_order != null).sort((a, b) => (a.queue_order ?? 0) - (b.queue_order ?? 0));
    if (current.some((article) => article.id === articleId)) return;
    await reorderQueue([...current.map((article) => article.id), articleId]);
  }, [articles, reorderQueue]);

  const removeFromQueue = useCallback(async (articleId: string) => {
    const current = articles.filter((article) => article.queue_order != null && article.id !== articleId).sort((a, b) => (a.queue_order ?? 0) - (b.queue_order ?? 0));
    await reorderQueue(current.map((article) => article.id));
  }, [articles, reorderQueue]);

  // Backwards-compatible name used by the reader: delete now means move to Trash.
  const deleteArticle = moveToTrash;

  const value = useMemo<ArchiveContextValue>(() => ({ articles, trashedArticles, resources, highlights, authMode, email, loading, error, refresh, signIn, signUp, signOut, updateProgress, toggleFavorite, setArticleStatus, addResource, updateResourceStatus, addHighlight, deleteArticle, moveToTrash, restoreArticle, permanentlyDeleteArticle, moveArticleToCollection, addToQueue, removeFromQueue, reorderQueue }), [articles, trashedArticles, resources, highlights, authMode, email, loading, error, refresh, signIn, signUp, signOut, updateProgress, toggleFavorite, setArticleStatus, addResource, updateResourceStatus, addHighlight, deleteArticle, moveToTrash, restoreArticle, permanentlyDeleteArticle, moveArticleToCollection, addToQueue, removeFromQueue, reorderQueue]);

  return <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>;
}

export function useArchive() {
  const context = useContext(ArchiveContext);
  if (!context) throw new Error('useArchive must be used within AppProvider');
  return context;
}
