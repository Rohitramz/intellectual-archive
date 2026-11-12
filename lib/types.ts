export type ResourceKind = 'book' | 'article' | 'course' | 'paper' | 'other';
export type ReadingStatus = 'unread' | 'reading' | 'finished';

export interface SummaryPoint {
  title: string;
  explanation: string;
}

export interface Resource {
  id?: string;
  title: string;
  kind: ResourceKind;
  author?: string;
  description?: string;
  why_read?: string;
  url?: string;
  topic?: string;
  status?: ReadingStatus;
  source_article_id?: string | null;
}

export interface Reference {
  title: string;
  author?: string;
  publisher?: string;
  year?: string;
  url?: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  content: string;
  category: string;
  topics: string[];
  reading_minutes: number;
  summary: SummaryPoint[];
  resources: Resource[];
  references: Reference[];
  cover_image?: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at?: string;
  progress?: number;
  reading_status?: ReadingStatus;
  content_hash?: string;
  source_url?: string | null;
  deleted_at?: string | null;
  collection?: string | null;
  queue_order?: number | null;
}

export interface Highlight {
  id: string;
  article_id: string;
  quote: string;
  note?: string;
  created_at: string;
}
