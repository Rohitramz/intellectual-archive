-- THE INTELLECTUAL ARCHIVE
-- Run this entire file in Supabase Dashboard > SQL Editor > New query.
-- Tables are private per user. The publishing route uses the server-only service-role key.

create extension if not exists pgcrypto;

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null,
  title text not null,
  subtitle text,
  content text not null,
  category text not null default 'Uncategorised',
  topics text[] not null default '{}',
  reading_minutes integer not null default 1,
  summary jsonb not null default '[]'::jsonb,
  resources jsonb not null default '[]'::jsonb,
  source_references jsonb not null default '[]'::jsonb,
  cover_image text,
  is_favorite boolean not null default false,
  content_hash text,
  source_url text,
  deleted_at timestamptz,
  collection text,
  queue_order integer,
  source text not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slug)
);
alter table public.articles add column if not exists deleted_at timestamptz;
alter table public.articles add column if not exists collection text;
alter table public.articles add column if not exists queue_order integer;
create index if not exists articles_user_deleted_idx on public.articles(user_id, deleted_at);
create index if not exists articles_user_collection_idx on public.articles(user_id, collection);
create index if not exists articles_user_queue_idx on public.articles(user_id, queue_order) where queue_order is not null;
create unique index if not exists articles_user_content_hash_idx
  on public.articles(user_id, content_hash) where content_hash is not null;
create index if not exists articles_user_created_idx on public.articles(user_id, created_at desc);
create index if not exists articles_topics_gin_idx on public.articles using gin(topics);

create table if not exists public.reading_state (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  article_id uuid not null references public.articles(id) on delete cascade,
  progress integer not null default 0 check (progress between 0 and 100),
  status text not null default 'unread' check (status in ('unread','reading','finished')),
  last_position integer not null default 0,
  updated_at timestamptz not null default now(),
  unique(user_id, article_id)
);

create table if not exists public.reading_list_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  resource_type text not null default 'article' check (resource_type in ('book','article','course','paper','other')),
  author text,
  description text,
  why_read text,
  url text,
  topic text,
  status text not null default 'unread' check (status in ('unread','reading','finished')),
  source_article_id uuid references public.articles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists reading_list_user_created_idx on public.reading_list_items(user_id, created_at desc);

create table if not exists public.highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  article_id uuid not null references public.articles(id) on delete cascade,
  quote text not null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists highlights_user_article_idx on public.highlights(user_id, article_id, created_at desc);

-- Updated-at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists articles_set_updated_at on public.articles;
create trigger articles_set_updated_at before update on public.articles
for each row execute procedure public.set_updated_at();

-- Enable Row Level Security
alter table public.articles enable row level security;
alter table public.reading_state enable row level security;
alter table public.reading_list_items enable row level security;
alter table public.highlights enable row level security;

-- Drop/recreate policies safely so this script is re-runnable
 drop policy if exists "Users can read their own articles" on public.articles;
 drop policy if exists "Users can insert their own articles" on public.articles;
 drop policy if exists "Users can update their own articles" on public.articles;
 drop policy if exists "Users can delete their own articles" on public.articles;
 create policy "Users can read their own articles" on public.articles for select using (auth.uid() = user_id);
 create policy "Users can insert their own articles" on public.articles for insert with check (auth.uid() = user_id);
 create policy "Users can update their own articles" on public.articles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
 create policy "Users can delete their own articles" on public.articles for delete using (auth.uid() = user_id);

 drop policy if exists "Users can manage their reading state" on public.reading_state;
 create policy "Users can manage their reading state" on public.reading_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
 drop policy if exists "Users can manage their reading list" on public.reading_list_items;
 create policy "Users can manage their reading list" on public.reading_list_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
 drop policy if exists "Users can manage their highlights" on public.highlights;
 create policy "Users can manage their highlights" on public.highlights for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Authenticated users only. The service-role publishing route bypasses RLS server-side.
grant select, insert, update, delete on public.articles to authenticated;
grant select, insert, update, delete on public.reading_state to authenticated;
grant select, insert, update, delete on public.reading_list_items to authenticated;
grant select, insert, update, delete on public.highlights to authenticated;
grant all on public.articles, public.reading_state, public.reading_list_items, public.highlights to service_role;
