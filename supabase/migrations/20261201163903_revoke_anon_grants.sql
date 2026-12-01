/*
# Revoke anon role grants on projects and tasks

1. Purpose
- The Supabase platform grants CRUD privileges on new tables to the `anon` role by default.
- This app requires sign-in, so the signed-out `anon` role should hold no privileges at all.

2. Security
- Revokes SELECT/INSERT/UPDATE/DELETE on `projects` and `tasks` from `anon`.
- Row level security already blocked every anonymous read/write; this removes the redundant grants so the signed-out role has zero reach.
- `authenticated` grants and all owner-scoped policies are unchanged.
*/

REVOKE SELECT, INSERT, UPDATE, DELETE ON projects FROM anon;
REVOKE SELECT, INSERT, UPDATE, DELETE ON tasks FROM anon;