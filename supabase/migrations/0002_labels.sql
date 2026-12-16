-- 0002_labels.sql
-- User-created labels, and which tasks they're attached to.
-- Requires 0001_tasks.sql.

begin;

create table public.labels (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null,
  -- A palette key, not a color value. The CSS decides what each one looks like.
  color      text not null default 'slate',
  created_at timestamptz not null default now(),

  constraint labels_name_valid check (length(btrim(name)) between 1 and 40),
  constraint labels_color_valid check (color in ('slate', 'clay', 'moss', 'ochre', 'plum', 'teal')),

  -- Lets task_labels reference (label_id, user_id).
  constraint labels_id_user_id_key unique (id, user_id)
);

-- "Bug" and "bug " count as the same label for one user. Other users can
-- still have their own. This index also serves lookups by user_id.
create unique index labels_user_name_key
  on public.labels (user_id, lower(btrim(name)));

create table public.task_labels (
  task_id    uuid not null,
  label_id   uuid not null,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),

  primary key (task_id, label_id),

  -- Foreign key checks bypass RLS, so a plain task_id reference would accept
  -- another user's task. Including user_id means the task, the label and this
  -- row must all belong to the same user.
  constraint task_labels_task_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade,
  constraint task_labels_label_fkey
    foreign key (label_id, user_id) references public.labels (id, user_id) on delete cascade
);

-- The primary key covers lookups by task. These cover deleting a label, and RLS.
create index task_labels_label_idx on public.task_labels (label_id, user_id);
create index task_labels_user_idx on public.task_labels (user_id);

-- Row level security: labels
alter table public.labels enable row level security;

revoke all on table public.labels from anon, authenticated;
grant select, insert, update, delete on table public.labels to authenticated;

create policy "labels_select_own" on public.labels
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "labels_insert_own" on public.labels
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "labels_update_own" on public.labels
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "labels_delete_own" on public.labels
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Row level security: task_labels
-- No update: labels are attached and removed, never edited in place.
alter table public.task_labels enable row level security;

revoke all on table public.task_labels from anon, authenticated;
grant select, insert, delete on table public.task_labels to authenticated;

create policy "task_labels_select_own" on public.task_labels
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "task_labels_insert_own" on public.task_labels
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "task_labels_delete_own" on public.task_labels
  for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
