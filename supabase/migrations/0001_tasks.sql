-- 0001_tasks.sql
-- The tasks table. Each row belongs to one user, enforced by RLS.

begin;

create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null,
  description text,
  status      text not null default 'todo',
  priority    text not null default 'normal',
  due_date    date,
  -- Order within a column, ascending. Fractional, so a task dropped between
  -- two others can take their midpoint without renumbering the column.
  position    double precision not null,
  created_at  timestamptz not null default now(),

  constraint tasks_title_not_blank check (length(btrim(title)) > 0),
  constraint tasks_status_valid check (status in ('todo', 'in_progress', 'in_review', 'done')),
  constraint tasks_priority_valid check (priority in ('low', 'normal', 'high')),

  -- Lets child tables reference (task_id, user_id), so a child row can only
  -- ever point at a task owned by the same user.
  constraint tasks_id_user_id_key unique (id, user_id)
);

-- Matches how the board reads tasks: per user, per column, in order.
create index tasks_user_status_position_idx
  on public.tasks (user_id, status, position);

-- Row level security
alter table public.tasks enable row level security;

-- Guests from anonymous sign-in use the "authenticated" role.
-- The "anon" role (no session at all) gets no access.
revoke all on table public.tasks from anon, authenticated;
grant select, insert, update, delete on table public.tasks to authenticated;

create policy "tasks_select_own" on public.tasks
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "tasks_insert_own" on public.tasks
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "tasks_update_own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "tasks_delete_own" on public.tasks
  for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
