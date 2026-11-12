-- Add the ordered article queue to an existing Archive database.
alter table public.articles add column if not exists queue_order integer;
create index if not exists articles_user_queue_idx on public.articles(user_id, queue_order) where queue_order is not null;
