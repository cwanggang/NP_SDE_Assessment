-- 0004_comments.sql
-- Comments on tasks. They can be added and read, but not edited or deleted
-- individually. Deleting a task deletes its comments.
-- Requires 0001_tasks.sql.

begin;

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now(),

  -- Needs at least one character that isn't a space or line break.
  constraint comments_body_valid check (body ~ '\S' and length(body) <= 5000),

  -- As with task_labels: foreign key checks bypass RLS, so user_id is part of
  -- the key. A comment can only go on a task its author owns.
  constraint comments_task_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade
);

-- Matches how comments are read: one task's, oldest first.
create index comments_task_created_idx on public.comments (task_id, created_at);
create index comments_user_idx on public.comments (user_id);

-- Row level security
alter table public.comments enable row level security;

revoke all on table public.comments from anon, authenticated;
grant select on table public.comments to authenticated;
-- Only these columns, so a client can't backdate a comment. The database
-- fills in the author and time.
grant insert (task_id, body) on table public.comments to authenticated;

create policy "comments_select_own" on public.comments
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "comments_insert_own" on public.comments
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

commit;
