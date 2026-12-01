# TaskFlow

A full-stack project and task management dashboard. Sign in, organize work into color-coded projects, break projects down into tasks with statuses, priorities, and due dates, and track progress at a glance.

## Features

- **Secure authentication** — email/password sign-up and sign-in powered by Supabase Auth. Every project and task is private to the account that created it.
- **Projects** — create, edit, and delete projects with a name, description, and accent color. Each project card shows live completion progress.
- **Tasks** — full CRUD for tasks within a project: title, notes, status (to do / in progress / done), priority (low / medium / high), and an optional due date. Overdue tasks are flagged automatically, and clicking a task's circle cycles its status.
- **Dashboard** — live totals for projects, tasks, completed work, and overdue items.
- **Quality UX** — loading states, empty states, visible error states with retry, toast notifications, inline field validation, and a responsive layout from mobile to desktop.

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide icons
- **Backend:** Supabase (Postgres database, row level security, email/password auth)
- **Tests:** Vitest (validation logic, the most safety-critical shared code)

## Setup

### 1. Configure environment variables

The project's `.env` file should contain:

```
VITE_SUPABASE_URL=<your project URL>
VITE_SUPABASE_ANON_KEY=<your anon key>
```

These are pre-populated in the Bolt environment.

### 2. Database

The schema is applied through migrations:

- `projects` — id, user_id, name, description, color, timestamps
- `tasks` — id, user_id, project_id, title, notes, status, priority, due_date, timestamps

Both tables have row level security enabled with owner-scoped policies: authenticated users can only read and write rows where `user_id` matches their own id. Deleting a project cascades to its tasks. To rebuild from scratch on a new Supabase project, replay the migration in the Supabase SQL editor or via the Supabase CLI.

### 3. Install and run

```bash
npm install
npm run dev
```

Open the local URL, create an account on the sign-up screen, and start adding projects.

## Available scripts

| Script              | Purpose                            |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Start the development server       |
| `npm run build`     | Production build                   |
| `npm run preview`   | Preview the production build       |
| `npm run test`      | Run the Vitest test suite          |
| `npm run typecheck` | TypeScript check with no emit      |
| `npm run lint`      | ESLint                             |

## Deployment

1. Build the app: `npm run build`.
2. Deploy the `dist/` folder to any static host (Netlify, Vercel, Cloudflare Pages, or Supabase hosting).
3. In your Supabase dashboard under Authentication → URL Configuration, add your deployed URL to the site URL and redirect allowlist so sign-ups work from production.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables on the hosting provider before building.

## Security notes

- Only the anon key is exposed to the browser; no service keys ship in the client bundle.
- All authorization is enforced in the database through row level security — the client cannot read another user's rows even if it is modified.
- Only `authenticated` database roles hold grants; the signed-out `anon` role has no access to application tables.
