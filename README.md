# Task Board

A Kanban task board built with Vite, React, TypeScript and Supabase. There's no sign-up: each
visitor gets a private board as a guest.

## Features

- Four columns: To Do, In Progress, In Review and Done
- Drag and drop with a mouse, touch or the keyboard. Moves show right away and go back if saving fails.
- Tasks with a description, priority, due date, labels and assignees
- Markers for tasks that are overdue or due soon
- Search by title, and filters by priority and label
- A detail panel with comments and an activity history
- Layouts for desktop and phones

## Local setup

You need Node.js 22.12 or later and a [Supabase](https://supabase.com) project.

### 1. Set up the database

In the Supabase dashboard:

1. Open **Authentication → Sign In / Providers** and turn on **Allow anonymous sign-ins**.
2. Open the **SQL Editor** and run each file in [`supabase/migrations`](supabase/migrations) once, in order:

   | File | Adds |
   |---|---|
   | `0001_tasks.sql` | Tasks |
   | `0002_labels.sql` | Labels, and which tasks they're on |
   | `0003_team_members.sql` | Team members, and who is assigned to what |
   | `0004_comments.sql` | Comments |
   | `0005_task_activity.sql` | Activity history, written by triggers |

### 2. Run the app

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and fill in both values from your Supabase project:

   | Variable | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | The project URL |
   | `VITE_SUPABASE_ANON_KEY` | The **publishable** key (or the legacy `anon` key) |

   Both end up in the browser, so never use a secret or `service_role` key.
3. Start the app: `npm run dev`

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run typecheck` | Type-check without building |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Serve the production build locally |

## Deployment

The app is a static site. On Vercel, import the repository with the **Vite** preset and add both
environment variables. They're built into the app, so redeploy after changing them.

## How it's organized

```
supabase/migrations/   tables, security policies and triggers
src/
  App.tsx              connects the data to the components
  components/          UI, each with its own CSS module
  hooks/               loading and saving data, drag and drop
  lib/                 Supabase client, requests and helpers
  styles/global.css    design tokens and base styles
  types/               types for the database and tasks
```

- **Data access:** only `hooks/` and `lib/` use Supabase. Components get data and callbacks through props.
- **Styling:** colors, type, spacing and sizes are CSS variables in `global.css`, so the app can be
  restyled from that file.

## Security

- **Private boards:** every table has row level security, so guests can only reach their own rows.
- **Linked rows:** foreign keys include the owner, so a label, assignee or comment can't be attached
  to someone else's task.
- **Activity history:** users can read it, but only database triggers can write it.

## Limitations

- A guest's board is tied to their browser. Clearing the site's data loses access to it.
- Changes made in another tab appear after a refresh.
