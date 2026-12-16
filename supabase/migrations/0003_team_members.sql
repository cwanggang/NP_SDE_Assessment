-- 0003_team_members.sql
-- People a user can assign to tasks, and who is assigned to what. Members are
-- names on one user's board. They aren't accounts and can't sign in.
-- Requires 0001_tasks.sql.

begin;

create table public.team_members (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Not unique: two people on a team can share a name.
  name       text not null,
  -- A palette key, not a color value. The CSS decides what each one looks like.
  color      text not null default 'slate',
  created_at timestamptz not null default now(),

  constraint team_members_name_valid check (length(btrim(name)) between 1 and 60),
  constraint team_members_color_valid
    check (color in ('slate', 'clay', 'moss', 'ochre', 'plum', 'teal')),

  -- Lets task_assignees reference (member_id, user_id).
  constraint team_members_id_user_id_key unique (id, user_id)
);

create index team_members_user_idx on public.team_members (user_id);

create table public.task_assignees (
  task_id    uuid not null,
  member_id  uuid not null,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),

  primary key (task_id, member_id),

  -- As with task_labels: foreign key checks bypass RLS, so user_id is part of
  -- each key. The task, the member and this row must share an owner.
  constraint task_assignees_task_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade,
  constraint task_assignees_member_fkey
    foreign key (member_id, user_id) references public.team_members (id, user_id) on delete cascade
);

-- The primary key covers lookups by task. These cover deleting a member, and RLS.
create index task_assignees_member_idx on public.task_assignees (member_id, user_id);
create index task_assignees_user_idx on public.task_assignees (user_id);

-- Row level security: team_members
alter table public.team_members enable row level security;

revoke all on table public.team_members from anon, authenticated;
grant select, insert, update, delete on table public.team_members to authenticated;

create policy "team_members_select_own" on public.team_members
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "team_members_insert_own" on public.team_members
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "team_members_update_own" on public.team_members
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "team_members_delete_own" on public.team_members
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Row level security: task_assignees
-- No update: people are assigned and unassigned, never edited in place.
alter table public.task_assignees enable row level security;

revoke all on table public.task_assignees from anon, authenticated;
grant select, insert, delete on table public.task_assignees to authenticated;

create policy "task_assignees_select_own" on public.task_assignees
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "task_assignees_insert_own" on public.task_assignees
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "task_assignees_delete_own" on public.task_assignees
  for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
