-- Add recoverable trash and named collections to existing Archive installations.
alter table public.articles add column if not exists deleted_at timestamptz;
alter table public.articles add column if not exists collection text;
create index if not exists articles_user_deleted_idx on public.articles(user_id, deleted_at);
create index if not exists articles_user_collection_idx on public.articles(user_id, collection);
