-- 0005_task_activity.sql
-- A history of each task, written only by triggers. Because the database
-- records every change itself, the log can't drift from what happened, and
-- users can't add, change or remove entries.
-- Requires 0001_tasks.sql and 0003_team_members.sql.

begin;

create table public.task_activity (
  -- Counts up, so events saved in the same instant keep their order.
  id         bigint generated always as identity primary key,
  task_id    uuid not null,
  user_id    uuid not null references auth.users (id) on delete cascade,
  event_type text not null,
  -- created:              {"status": "todo"}
  -- status_changed:       {"from": "todo", "to": "in_progress"}
  -- edited:               {"fields": ["title", "due_date"]}
  -- assigned, unassigned: {"member_name": "Ada Lovelace"}
  details    jsonb not null default '{}',
  created_at timestamptz not null default now(),

  constraint task_activity_event_type_valid
    check (event_type in ('created', 'status_changed', 'edited', 'assigned', 'unassigned')),
  constraint task_activity_task_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade
);

-- Matches how the timeline is read: one task's events, newest first.
create index task_activity_task_created_idx
  on public.task_activity (task_id, created_at desc, id desc);
create index task_activity_user_idx on public.task_activity (user_id);

-- Row level security: read only. There are no insert, update or delete
-- policies or grants, so only the triggers below can write here.
alter table public.task_activity enable row level security;

revoke all on table public.task_activity from anon, authenticated;
grant select on table public.task_activity to authenticated;

create policy "task_activity_select_own" on public.task_activity
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- The trigger functions are "security definer": they run as their owner, which
-- is what lets them write to a table the user can't. An empty search_path
-- means every name must be spelled out, so none can be swapped for another.

create function public.log_task_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.task_activity (task_id, user_id, event_type, details)
  values (new.id, new.user_id, 'created', jsonb_build_object('status', new.status));
  return null;
end;
$$;

create function public.log_task_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  edited_fields text[] := '{}';
begin
  if new.status is distinct from old.status then
    insert into public.task_activity (task_id, user_id, event_type, details)
    values (
      new.id, new.user_id, 'status_changed',
      jsonb_build_object('from', old.status, 'to', new.status)
    );
  end if;

  -- Position is left out on purpose: reordering a column isn't worth logging.
  if new.title is distinct from old.title then
    edited_fields := array_append(edited_fields, 'title');
  end if;
  if new.description is distinct from old.description then
    edited_fields := array_append(edited_fields, 'description');
  end if;
  if new.priority is distinct from old.priority then
    edited_fields := array_append(edited_fields, 'priority');
  end if;
  if new.due_date is distinct from old.due_date then
    edited_fields := array_append(edited_fields, 'due_date');
  end if;

  if cardinality(edited_fields) > 0 then
    insert into public.task_activity (task_id, user_id, event_type, details)
    values (new.id, new.user_id, 'edited', jsonb_build_object('fields', edited_fields));
  end if;
  return null;
end;
$$;

create function public.log_task_assigned()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Stores the name, not the ID, so history still reads correctly later.
  insert into public.task_activity (task_id, user_id, event_type, details)
  select new.task_id, new.user_id, 'assigned', jsonb_build_object('member_name', member.name)
  from public.team_members as member
  where member.id = new.member_id;
  return null;
end;
$$;

create function public.log_task_unassigned()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- This also fires when a task or member is deleted, which removes its
  -- assignments. The joins then find nothing, so nothing is logged: a deleted
  -- task has no history, and log_member_deleted covers deleted members.
  insert into public.task_activity (task_id, user_id, event_type, details)
  select task.id, task.user_id, 'unassigned', jsonb_build_object('member_name', member.name)
  from public.tasks as task
  join public.team_members as member on member.id = old.member_id
  where task.id = old.task_id;
  return null;
end;
$$;

create function public.log_member_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Runs before the member is deleted, while their name and assignments exist.
  -- The join to auth.users skips this when the whole account is being deleted.
  insert into public.task_activity (task_id, user_id, event_type, details)
  select task.id, task.user_id, 'unassigned', jsonb_build_object('member_name', old.name)
  from public.task_assignees as assignee
  join public.tasks as task on task.id = assignee.task_id
  join auth.users as account on account.id = task.user_id
  where assignee.member_id = old.id;
  return old;
end;
$$;

-- Triggers don't need these permissions, so nobody gets to call them directly.
revoke execute on function
  public.log_task_created(),
  public.log_task_updated(),
  public.log_task_assigned(),
  public.log_task_unassigned(),
  public.log_member_deleted()
from public, anon, authenticated;

create trigger tasks_log_created
  after insert on public.tasks
  for each row execute function public.log_task_created();

create trigger tasks_log_updated
  after update on public.tasks
  for each row execute function public.log_task_updated();

create trigger task_assignees_log_assigned
  after insert on public.task_assignees
  for each row execute function public.log_task_assigned();

create trigger task_assignees_log_unassigned
  after delete on public.task_assignees
  for each row execute function public.log_task_unassigned();

create trigger team_members_log_deleted
  before delete on public.team_members
  for each row execute function public.log_member_deleted();

-- Give tasks that already exist a starting point. Their original status isn't
-- known, so it's left out.
insert into public.task_activity (task_id, user_id, event_type, created_at)
select id, user_id, 'created', created_at
from public.tasks;

commit;
