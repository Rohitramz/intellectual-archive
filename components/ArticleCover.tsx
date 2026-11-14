'use client';

import { useState } from 'react';
import { BookOpen, Brain, Globe2, Landmark, Microscope, Network, Sprout, TrendingUp } from 'lucide-react';
import type { Article } from '@/lib/types';
import { displayCategory } from '@/lib/format';

function iconFor(category: string) {
  const value = category.toLowerCase();
  if (/evolution|life|biology/.test(value)) return Sprout;
  if (/history|civil|religion/.test(value)) return Landmark;
  if (/geography|earth|geo/.test(value)) return Globe2;
  if (/econom/.test(value)) return TrendingUp;
  if (/human|mind|psych|conscious/.test(value)) return Brain;
  if (/tech|future|network/.test(value)) return Network;
  if (/science|cosmos/.test(value)) return Microscope;
  return BookOpen;
}

export function ArticleCover({ article, variant = 'card' }: { article: Article; variant?: 'card' | 'hero' | 'mini' }) {
  const [failed, setFailed] = useState(false);
  const category = displayCategory(article.category, article.title, article.subtitle ?? '');
  const Icon = iconFor(category);
  return <div className={`article-cover-visual article-cover-${variant} category-cover-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
    {article.cover_image && !failed && <img src={article.cover_image} alt="" loading={variant === 'hero' ? 'eager' : 'lazy'} onError={() => setFailed(true)} onLoad={(event) => { const image = event.currentTarget; const ratio = image.naturalWidth / Math.max(1, image.naturalHeight); if (image.naturalWidth < 600 || image.naturalHeight < 260 || ratio < 1.15 || ratio > 2.4) setFailed(true); }} />}
    <div className="article-cover-fallback"><span className="cover-orbit cover-orbit-one"/><span className="cover-orbit cover-orbit-two"/><Icon size={variant === 'mini' ? 22 : variant === 'hero' ? 74 : 42} strokeWidth={1}/><small>{category || 'THE ARCHIVE'}</small></div>
    <span className="article-cover-category">{category || 'Ideas & Philosophy'}</span>
  </div>;
}
