# Kanban Task Board: Build Plan

30 steps in 9 phases. Steps are numbered globally, so "start step 12" is unambiguous.

**How each step runs:** I do that step only, run `npm run build` and `npm run typecheck`, tell you how to verify it, then stop. You commit using the suggested message (or ask me to). I stop at every **[MANUAL]** block until you confirm.

**Sizing:** each step fits in a 15–45 minute sitting including your review. Most of that is your manual setup and checking; my coding part is usually a few minutes.

---

## Decisions to review first

### Where I deviate from, or interpret, the brief

| # | Decision | Why |
|---|---|---|
| D1 | **Use Supabase's publishable key (`sb_publishable_...`) as the value of `VITE_SUPABASE_ANON_KEY`.** The variable name stays the same. | Supabase is deprecating the legacy `anon` key. The publishable key has the same low privileges and is safe in a frontend. Never use `sb_secret_...` or `service_role`. |
| D2 | **Every migration includes explicit `GRANT`s.** | New Supabase projects no longer expose new `public` tables to the API automatically. Without grants, requests fail with `42501 permission denied` even when RLS is right. |
| D3 | **dnd-kit `MouseSensor` + `TouchSensor` + `KeyboardSensor`**, not `PointerSensor` + `TouchSensor`. | `PointerSensor` also fires for touches, so it competes with the touch sensor's long-press delay and breaks scrolling on phones. This still covers mouse and touch. |
| D4 | **Join and child tables use composite foreign keys** such as `(task_id, user_id) → tasks (id, user_id)`. | Foreign key checks bypass RLS. With only `user_id = auth.uid()`, a user could attach rows to someone else's task ID. This makes that impossible in the database. |
| D5 | **Label and member colors come from a fixed palette of 6 muted colors**, stored as a key (`slate`, `clay`, ...) and not a hex value. | Keeps the UI quiet and means your design pass can restyle them from the one CSS file. |
| D6 | **Deploy is Phase 4, before create/edit.** | Your phase list put it later, but you also asked for it right after the board renders real data. I followed the second. |
| D7 | **Edit and delete are included in the core.** | The brief lists a create/edit phase but doesn't mention delete. A board without it feels broken. |

### Defaults I picked

- **Priority:** `not null default 'normal'`, so "optional" means the user can ignore the field.
- **Due date:** a plain `date`, compared in the user's local timezone. *Overdue* = before today; *due soon* = today through 2 days from now. Done tasks are never either.
- **Position:** `double precision`. New tasks go to the bottom of their column (last position + 1024). A dropped task takes the midpoint of its neighbors, so one drop normally updates one row. If a gap gets too small, that column is renumbered.
- **Rollback:** restores only the task that failed, so other moves made in the meantime survive.
- **State:** React hooks only, no Redux or React Query.
- **Not planned:** realtime sync, automated tests, upgrading a guest to a permanent account, sample data for new guests. If you want one addition, I'd pick a few Vitest tests for the position and due-date helpers.

### Things to know

- **Guest boards live in browser storage.** Clearing site data loses access to that board. This goes in the writeup as a tradeoff.
- **Anonymous sign-ins are limited to 30 per hour per IP by default.** Each new incognito session uses one. If sign-in suddenly fails during testing, check this first.
- **Free Supabase projects can be paused after a period of inactivity.** Open the live app shortly before submitting and during the review window.

---

## Target structure

```
supabase/migrations/
  0001_tasks.sql
  0002_labels.sql
  0003_team_members.sql
  0004_comments.sql
  0005_task_activity.sql
src/
  main.tsx, App.tsx
  styles/global.css      all design tokens + base styles
  types/database.ts      DB row types
  lib/                   supabase.ts, constants.ts, position.ts, dates.ts, filters.ts
  hooks/                 useSession, useTasks, useLabels, useTeamMembers, useComments, useActivity
  components/            presentational UI, each with a .module.css
```

**Boundary rule:** only `lib/` and `hooks/` may import the Supabase client. Components get data and callbacks through props.

## Schema overview

| Table | Columns besides `user_id` and `created_at` | Client access |
|---|---|---|
| `tasks` | `id`, `title`, `description`, `status`, `priority`, `due_date`, `position` | select, insert, update, delete |
| `labels` | `id`, `name`, `color` | select, insert, update, delete |
| `task_labels` | `task_id`, `label_id` (composite PK) | select, insert, delete |
| `team_members` | `id`, `name`, `color` | select, insert, update, delete |
| `task_assignees` | `task_id`, `member_id` (composite PK) | select, insert, delete |
| `comments` | `id`, `task_id`, `body` | select, insert |
| `task_activity` | `id`, `task_id`, `event_type`, `details` (jsonb) | **select only**; rows come from triggers |

Every table gets `user_id uuid not null default auth.uid() references auth.users on delete cascade`, RLS enabled, and one policy per allowed operation:

```sql
-- pattern, repeated per table and per operation
alter table public.tasks enable row level security;
revoke all on public.tasks from anon, authenticated;
grant select, insert, update, delete on public.tasks to authenticated;

create policy "tasks_update_own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
```

Anonymous guests use the `authenticated` database role, not `anon`, so `anon` gets nothing.

---

# Phase 1: Setup

### Step 1. Scaffold the project
**Build:** Vite + React + TypeScript (strict), `typecheck` script, dependencies (`@supabase/supabase-js`, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`), `.gitignore` covering `.env`, `.env.local` and `.env*.local`, a blank-valued `.env.example`, short README.

**Files:** `package.json`, `package-lock.json`, `tsconfig*.json`, `vite.config.ts`, `index.html`, `.gitignore`, `.env.example`, `README.md`, `src/main.tsx`, `src/App.tsx`

**Done when:** `npm run dev` shows a page with the app name, and `git check-ignore .env.local` prints `.env.local`.

**Commit:** `chore: scaffold Vite React TypeScript app`

### Step 2. Design tokens and static board shell
**Build:** CSS variables for colors, spacing, type scale, borders, column width and the 6-color palette. App header and four empty columns: side by side on desktop, horizontal scroll on mobile.

**Files:** `src/styles/global.css`, `src/lib/constants.ts`, `src/components/{AppHeader,Board,Column}.tsx` + CSS modules, `src/App.tsx`

**Done when:** four labeled columns show on desktop; at 375px wide in DevTools the columns scroll sideways but the page itself doesn't. Changing `--color-border` in `global.css` changes every border.

**Commit:** `feat: add design tokens and board layout`

---

# Phase 2: Schema and auth

### Step 3. Create the Supabase project
**[MANUAL — YOU DO THIS]** *(Dashboard labels shift occasionally; if one doesn't match, tell me what you see.)*

1. Go to https://supabase.com/dashboard and sign in.
2. Click **New project**. Choose your organization.
3. Name it `kanban-board`, generate a database password, and save it in a password manager. The app never needs it.
4. Pick the region closest to you. If asked about exposing new tables automatically, leave it **off**; our migrations grant access explicitly. Click **Create new project** and wait for it to finish.
5. Open **Authentication → Sign In / Providers**. Turn on **Allow anonymous sign-ins** and click **Save**.
6. Open **Project Settings → API Keys**. Copy the **publishable** key (`sb_publishable_...`). If you only see legacy keys, copy `anon`. **Do not copy the secret or `service_role` key.**
7. Click **Connect** at the top of the dashboard and copy the **Project URL** (`https://<ref>.supabase.co`).
8. In the repo root, copy `.env.example` to `.env.local` and fill it in, with no quotes:
   ```
   VITE_SUPABASE_URL=https://<ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_...
   ```

**Files:** `.env.local` (local only)

**Done when:** `.env.local` has both values and `git status` does **not** list it.

**Commit:** none

### Step 4. `tasks` migration
**Build:** the `tasks` table with checks on status, priority and non-blank title; `unique (id, user_id)` for later composite keys; an index on `(user_id, status, position)`; RLS, grants and four policies.

**Files:** `supabase/migrations/0001_tasks.sql`

**[MANUAL — YOU DO THIS]**
1. In Supabase, open **SQL Editor** and start a new query.
2. Paste all of `0001_tasks.sql` and click **Run**. Expect "Success. No rows returned".
3. In a new query, run:
   ```sql
   select tablename, rowsecurity from pg_tables where schemaname = 'public';
   select policyname, cmd, roles from pg_policies where tablename = 'tasks';
   ```
   Run them one at a time, since the editor may show only the last result.

**Done when:** `tasks` shows `rowsecurity = true` and there are four policies, all for `{authenticated}`.

**Commit:** `feat(db): add tasks table with RLS`

### Step 5. Client and automatic guest session
**Build:** typed Supabase client with a clear message if env vars are missing. `useSession` restores the existing session or signs in anonymously. Two traps handled here:
- React StrictMode runs effects twice in development, so sign-in is shared through one promise and can't create two guests.
- A network failure shows an error with Retry. It never creates a replacement guest, which would orphan the user's board.

**Files:** `src/types/database.ts`, `src/lib/supabase.ts`, `src/hooks/useSession.ts`, `src/App.tsx`

**Done when:** after first load, **Authentication → Users** shows exactly **one** anonymous user. Refreshing doesn't add another.

**Commit:** `feat: sign in guests anonymously on first visit`

---

# Phase 3: Board

### Step 6. Render real tasks
**Build:** `useTasks` fetches tasks and groups them by status, ordered by position. Cards show title, priority and due date as plain text. Basic loading and error text for now; Step 14 finishes these. The query deliberately has **no** `user_id` filter, so the isolation we see in Step 8 comes from RLS itself.

**Files:** `src/hooks/useTasks.ts`, `src/components/{TaskCard,Column,Board}.tsx` + CSS, `src/App.tsx`

**[MANUAL — YOU DO THIS]** Add sample rows. The SQL editor has no logged-in user, so this assigns them to your newest guest:
```sql
insert into public.tasks (title, status, priority, due_date, position, user_id)
select v.title, v.status, v.priority, v.due_date, v.position, u.id
from (values
  ('Write project brief', 'todo',        'high',   current_date + 1,  1024::float8),
  ('Set up database',     'in_progress', 'normal', null::date,        1024),
  ('Review wireframes',   'in_review',   'low',    current_date - 2,  1024),
  ('Create repository',   'done',        'normal', null::date,        1024)
) as v(title, status, priority, due_date, position)
cross join (select id from auth.users order by created_at desc limit 1) u;
```

**Done when:** refreshing the app shows one task in each column.

**Commit:** `feat: render tasks from Supabase`

---

# Phase 4: Early deploy

### Step 7. Deploy to Vercel
**Build:** nothing new; I confirm a clean production build first.

**[MANUAL — YOU DO THIS]**
1. Commit and run `git push -u origin main`.
2. Go to https://vercel.com and sign in with GitHub.
3. Click **Add New → Project**, find `NP_SDE_Assessment`, and click **Import**. If it's missing, adjust the GitHub app permissions from that screen.
4. Confirm **Framework Preset** is **Vite**. Leave the build command (`npm run build`) and output directory (`dist`) as they are.
5. Under **Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with the values from `.env.local`. A warning that `VITE_` values are visible in the browser is expected here.
6. Click **Deploy**, then open the project's **production domain** (under **Domains**). Share this one; deployment-specific URLs may ask visitors to log in to Vercel.

If you change env vars later, redeploy: Vite bakes them in at build time.

**Done when:** the production URL loads in an incognito window and shows an empty board. It's empty because that's a different guest, which is correct.

**Commit:** none needed beyond the push

### Step 8. Prove RLS works
**[MANUAL — YOU DO THIS]**

*Test A: two browsers*
1. Open the live URL in a normal window and an incognito window.
2. In **Authentication → Users**, find the two newest guests. Copy their IDs as A and B.
3. In the SQL editor, give each one a task:
   ```sql
   insert into public.tasks (title, position, user_id) values
     ('Belongs to A', 1024, '<A>'),
     ('Belongs to B', 1024, '<B>');
   ```
4. Refresh both windows. Each must show only its own task.

*Test B: try to break in.* This acts as user A inside a transaction that is rolled back:
```sql
begin;
select set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
set local role authenticated;
insert into public.tasks (title, position, user_id) values ('Forged', 1, '<B>');
rollback;
```
Expect: `new row violates row-level security policy for table "tasks"`. If the editor then reports an aborted transaction, run `rollback;` alone.

**Done when:** each window shows only its own task and the forged insert is rejected. Take a screenshot for the writeup.

**Commit:** none

---

# Phase 5: Create and edit

### Step 9. Create a task
**Build:** "New task" opens a form in a native `<dialog>`: title (required, trimmed), description, priority, due date, status (default To Do). The button is disabled while saving. On failure the form stays open with the input intact.

**Files:** `src/components/{TaskForm,Dialog}.tsx` + CSS, `src/hooks/useTasks.ts`, `src/App.tsx`

**Done when:** a title-only task appears in To Do and survives a refresh. A title of only spaces is rejected with a message.

**Commit:** `feat: create tasks`

### Step 10. Edit and delete a task
**Build:** clicking a card's title opens the same form, prefilled. Saves send only changed fields, so an edit can't overwrite a move. Delete asks for confirmation.

**Files:** `src/components/{TaskForm,TaskCard}.tsx`, `src/hooks/useTasks.ts`, `src/App.tsx`

**Done when:** edits persist after refresh, clearing a due date works, and a deleted task stays gone.

**Commit:** `feat: edit and delete tasks`

---

# Phase 6: Drag and drop

### Step 11. Drag interaction (local only)
**Build:** sortable cards and droppable columns, including empty ones. A 5px mouse threshold keeps clicks working; a 200ms touch delay keeps scrolling working. Position math goes in pure functions.

**Files:** `src/lib/position.ts`, `src/components/{Board,Column,TaskCard}.tsx` + CSS, `src/hooks/useTasks.ts`

**Done when:** you can reorder within a column, move between columns and drop into an empty column, and clicking a title still opens the form. Refreshing resets the order for now.

**Commit:** `feat: drag tasks within and between columns`

### Step 12. Persist drops, with rollback
**Build:** a drop updates the UI immediately, then saves `status` and `position`. On failure only that task returns to where it was, with a dismissible message. If a card is moved twice quickly, saves run in order so an old response can't undo the newer move.

**Files:** `src/hooks/useTasks.ts`, `src/lib/position.ts`, `src/components/ErrorBanner.tsx` + CSS, `src/App.tsx`

**Done when:**
- Moves and order survive a refresh.
- With DevTools **Network → Offline**, a dropped card snaps back and an error appears.
- Back online, dragging works again.

**Commit:** `feat: persist drag and drop with optimistic rollback`

### Step 13. Touch and keyboard
**Build:** fixes found on a real device, keyboard dragging, and a visible focus outline.

**Files:** `src/components/{Board,TaskCard}.tsx` + CSS

**[MANUAL — YOU DO THIS]**
1. Push, wait for the Vercel deploy, and open the live URL on your phone.
2. Swipe across the board. It should scroll without picking up a card.
3. Press and hold a card for a moment, then drag it to another column and refresh.

**Done when:** the phone checks pass. On desktop, Tab to a card, Space, arrow keys, Space moves it.

**Commit:** `fix: improve touch and keyboard dragging`

---

# Phase 7: States and core checkpoint

### Step 14. Loading, empty and error states
**Build:** a layout-stable loading state; a board-level empty state with a "New task" action; a quiet "No tasks" for empty columns; a full error state with Retry for failed loads. Uses `role="status"` and `role="alert"`.

**Files:** `src/components/{LoadingState,EmptyState,ErrorState}.tsx` + CSS, `src/components/Board.tsx`, `src/App.tsx`

**Done when:**
- **Loading:** visible with Network throttled to **Slow 3G** (or **3G**).
- **Empty:** visible in a new incognito window.
- **Error:** in DevTools, block requests to `*supabase.co*` and refresh. Unblock, click Retry, and the board loads.

**Commit:** `feat: add loading, empty and error states`

### Step 15. Core checkpoint
**Build:** go through every Required item against the live site and fix what fails. No new features.

**Files:** only what needs fixing

**[MANUAL — YOU DO THIS]** Push, then on the live URL: create, edit, drag, refresh and delete a task, then repeat in incognito.

**Done when:** every Required item passes live. **The project is submittable from here on.**

**Commit:** `fix: core checkpoint fixes` (if needed), then tag it: `git tag core-complete`

---

# Phase 8: Advanced features

Push after every step so each one is checked live. **Run a new migration before pushing the code that depends on it**, or the live site will break briefly.

## 8.1 Due-date indicators

### Step 16. Overdue and due soon
**Build:** text indicators such as "Overdue · Dec 12" and "Due tomorrow". Dates are parsed as local days, because `new Date('2026-12-15')` is UTC and shows the wrong day in the Americas.

**Files:** `src/lib/dates.ts`, `src/components/{DueDate,TaskCard}.tsx` + CSS

**Done when:** tasks due yesterday, today, in 2 days and in 10 days read as overdue, due soon, due soon and neutral. Moving the overdue one to Done removes the indicator.

**Commit:** `feat: add due date indicators`

## 8.2 Search and filter

### Step 17. Search by title, filter by priority
**Build:** case-insensitive search and a priority select that combine, a Clear button, and a "No tasks match" state distinct from an empty board. Dragging stays enabled while filtered: the new position is worked out against the full column, so hidden tasks keep their order.

**Files:** `src/lib/filters.ts`, `src/components/FilterBar.tsx` + CSS, `src/lib/position.ts`, `src/App.tsx`

**Done when:** search and priority narrow the board together, and a card dragged while filtered is in a sensible place after Clear.

**Commit:** `feat: search and filter tasks`

## 8.3 Summary

### Step 18. Board summary
**Build:** "12 total · 4 completed · 2 overdue" in the header, derived from loaded tasks. It counts the whole board, not the filtered view.

**Files:** `src/components/BoardSummary.tsx` + CSS, `src/components/AppHeader.tsx`, `src/App.tsx`

**Done when:** numbers update immediately on create, move and delete, and don't change while filtering.

**Commit:** `feat: add board summary`

## 8.4 Labels

### Step 19. Labels migration
**Build:** `labels` (name unique per user, ignoring case) and `task_labels`, with composite foreign keys, cascading deletes, RLS, grants and types.

**Files:** `supabase/migrations/0002_labels.sql`, `src/types/database.ts`

**[MANUAL — YOU DO THIS]** Paste `0002_labels.sql` into a new SQL Editor query and click **Run**. Then run the first check query from Step 4.

**Done when:** `labels` and `task_labels` both show `rowsecurity = true`.

**Commit:** `feat(db): add labels tables with RLS`

### Step 20. Create and assign labels
**Build:** a label picker in the task form to create, attach and remove labels, plus label deletion with confirmation. Labels show on cards as small text.

**Files:** `src/hooks/{useLabels,useTasks}.ts`, `src/components/{LabelPicker,LabelTag,TaskForm,TaskCard}.tsx` + CSS

**Done when:** a task can hold two labels that survive a refresh, and deleting a label removes it from every card.

**Commit:** `feat: create and assign labels`

### Step 21. Filter by label
**Build:** a label select in the filter bar that combines with search and priority.

**Files:** `src/lib/filters.ts`, `src/components/FilterBar.tsx`, `src/App.tsx`

**Done when:** all three filters work together, and deleting the currently selected label resets that filter.

**Commit:** `feat: filter tasks by label`

## 8.5 Team members and assignees

### Step 22. Team migration
**Build:** `team_members` and `task_assignees`, following the labels pattern.

**Files:** `supabase/migrations/0003_team_members.sql`, `src/types/database.ts`

**[MANUAL — YOU DO THIS]** Paste `0003_team_members.sql` into a new SQL Editor query and click **Run**. Then run the first check query from Step 4.

**Done when:** both new tables show `rowsecurity = true`.

**Commit:** `feat(db): add team member tables with RLS`

### Step 23. Manage team members
**Build:** a "Team" dialog to add members (name + palette color), list them and remove them. Square initials avatar component.

**Files:** `src/hooks/useTeamMembers.ts`, `src/components/{TeamDialog,Avatar}.tsx` + CSS, `src/components/AppHeader.tsx`, `src/App.tsx`

**Done when:** "Ada Lovelace" shows as "AL", "Cher" as "C", and members survive a refresh.

**Commit:** `feat: manage team members`

### Step 24. Assign members to tasks
**Build:** a multi-select assignee picker in the task form. Cards show up to three avatars, then "+N", with full names for screen readers and on hover.

**Files:** `src/components/{AssigneePicker,AvatarGroup,TaskForm,TaskCard}.tsx` + CSS, `src/hooks/useTasks.ts`

**Done when:** a task with four assignees shows three avatars and "+1" after a refresh, and removing a member clears them from cards.

**Commit:** `feat: assign team members to tasks`

## 8.6 Detail panel and comments

### Step 25. Task detail panel
**Build:** clicking a card opens a side panel (full width on mobile) containing the edit form, labels, assignees and delete. It replaces the edit dialog; create still uses the dialog. Closes with Escape or the close button and returns focus to the card.

**Files:** `src/components/TaskDetailPanel.tsx` + CSS, `src/components/TaskForm.tsx`, `src/App.tsx`

**Done when:** everything the edit dialog did works in the panel, on desktop and at 375px.

**Commit:** `feat: add task detail panel`

### Step 26. Comments
**Build:** `comments` table (non-blank body, no editing), plus a chronological list, oldest first, with timestamps and an add box. The section has its own loading, empty and error states.

**Files:** `supabase/migrations/0004_comments.sql`, `src/types/database.ts`, `src/hooks/useComments.ts`, `src/components/CommentList.tsx` + CSS, `src/lib/dates.ts`, `src/components/TaskDetailPanel.tsx`

**[MANUAL — YOU DO THIS]** Paste `0004_comments.sql` into a new SQL Editor query and click **Run**. Then run the first check query from Step 4 and confirm `comments` is `true`.

**Done when:** two comments appear in order with times, survive a refresh, and don't show on other tasks.

**Commit:** `feat: add task comments`

## 8.7 Activity log

### Step 27. Activity migration and triggers
**Build:** `task_activity` filled only by Postgres triggers:
- **On `tasks`:** created, status changed (from/to), and edited (which fields). Position-only reordering isn't logged.
- **On `task_assignees`:** assigned and unassigned, storing the member's name so history still reads correctly later.

Details that matter:
- Clients can only `select`. The trigger functions are `security definer` with an empty `search_path`, so users can't forge or erase history.
- Deleting a task cascades to its assignees, which fires the unassign trigger. It must skip tasks that no longer exist, or the delete would fail.
- Existing tasks get a backfilled "created" entry.

**Files:** `supabase/migrations/0005_task_activity.sql`, `src/types/database.ts`

**[MANUAL — YOU DO THIS]**
1. Paste `0005_task_activity.sql` into a new SQL Editor query and click **Run**.
2. In the app, move a task, edit its title, and assign someone.
3. Run:
   ```sql
   select event_type, details, created_at from public.task_activity order by created_at desc limit 10;
   ```
4. In the app, delete a task that has an assignee.

**Done when:** the query shows those three events, reordering within a column adds nothing, and the delete succeeds.

**Commit:** `feat(db): log task activity with triggers`

### Step 28. Activity timeline
**Build:** a newest-first timeline in the panel, such as "Moved from To Do → In Progress · 2 hours ago", with the exact time on hover. It refreshes after a change to the open task is saved.

**Files:** `src/hooks/useActivity.ts`, `src/components/ActivityTimeline.tsx` + CSS, `src/lib/dates.ts`, `src/components/TaskDetailPanel.tsx`

**Done when:** status changes, edits and assignments all read as clear sentences, and saving in the panel adds an entry without a page refresh.

**Commit:** `feat: show activity timeline`

---

# Phase 9: Final checks and writeup

### Step 29. Final audit
**Build:** check git history for secrets, confirm no Supabase imports in components and no hardcoded visual values outside `global.css`, remove dead code, finish the README.

**Files:** whatever needs cleanup, `README.md`

**[MANUAL — YOU DO THIS]**
1. Run this in the SQL editor. It should return **no rows**:
   ```sql
   select tablename from pg_tables where schemaname = 'public' and not rowsecurity;
   ```
2. In Supabase, open **Advisors → Security Advisor** and send me any warnings. Notes about anonymous users having access are expected, since every user here is a guest.
3. On the live URL, in normal and incognito windows, create a task, label, member and comment in each. Neither should see the other's.
4. Confirm the GitHub repo is accessible to your reviewers.

**Done when:** all four pass and the live site has no console errors.

**Commit:** `chore: final cleanup and audit`

### Step 30. `WRITEUP_NOTES.md`
**Build:**
1. Overview and design decisions
2. Live URL and repo URL: `<LIVE_URL>`, `<REPO_URL>`
3. Full SQL schema, combined from all five migrations
4. Local setup instructions
5. Advanced features and how each works
6. Tradeoffs and what I'd improve

**Files:** `WRITEUP_NOTES.md`

**[MANUAL — YOU DO THIS]** Fill in both URLs, add screenshots (board, detail panel, RLS test), rewrite it in your own voice, and export the PDF.

**Done when:** the SQL matches the migration files and someone could set the project up from the instructions alone.

**Commit:** `docs: add writeup notes`

---

## If time runs short

Stop after any completed feature; each one leaves the app working. Step 15 is the minimum. Always save time for Steps 29 and 30, and cut from the end of the advanced list (activity log first).
