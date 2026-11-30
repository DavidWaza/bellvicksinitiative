# Supabase (database, staff logins, file storage)

The plan is in [`docs/backend-architecture.md`](../docs/backend-architecture.md). This folder holds the
database itself, as code:

| Path | What |
| --- | --- |
| `migrations/` | The schema, security rules (Row Level Security), stock functions and storage buckets, in order. **Never change the production database by hand**: add a new migration instead. |
| `seed.sql` | Starting data: settings (prices, fees) and BGAI's "Give to a child" school items. Safe to run again. |

## Setting up a project (once)

1. **Create the project** in the Bellvicks Supabase account: name `bellvicks-initiative`, the region
   closest to Nigeria (London, `eu-west-2`, unless an African region is offered), a strong database password
   saved in a password manager.
2. **Apply the database.** Either:
   - the Supabase connector in Claude (reconnected to this account) applies `migrations/` in order, then
     `seed.sql`; or
   - in the dashboard's **SQL Editor**, run each file in `migrations/` in filename order, then `seed.sql`.
3. **Staff login settings** (Authentication):
   - **Sign-ups: OFF** (Authentication → Providers → Email → "Allow new users to sign up" off). Staff are invited only.
   - **Multi-factor (TOTP): ON**. The admin requires it; the database refuses staff without it.
   - **Site URL** = `https://www.bellvicksinitiative.org`; redirect URLs include `/admin/**` and
     `http://localhost:6300/admin/**`.
4. **The first owner:** Authentication → Users → **Invite user** → `info@bellvicksinitiative.org`. Then
   in the SQL Editor:
   ```sql
   select public.bootstrap_owner('info@bellvicksinitiative.org', 'Bellvicks Admin');
   ```
   It works once only; everyone else is invited from the admin dashboard.
5. **Keys** (Project Settings → API) go into `.env` locally and **Vercel → Settings → Environment
   Variables** for the live site:
   - `NUXT_SUPABASE_URL`
   - `NUXT_SUPABASE_ANON_KEY`
   - `NUXT_SUPABASE_SERVICE_ROLE_KEY` (**secret**: bypasses every security rule; server only, never shared)

Until the keys are set, the website runs exactly as before (emails only).

## Rules for changes

- Every new table: `enable row level security` + `force row level security`, `revoke all … from anon`,
  and explicit policies per role group (see `20261130000200_security.sql`). No policy = no access.
  Table privileges come from the default privileges set in `20261130000600_grants.sql`.
- Policies call `private.has_role(...)` / `private.is_staff()` (the `private` schema isn't exposed by the API).
- After a migration: regenerate `app/shared/database.types.ts` and check Supabase's security advisor.
- Money in `bigint` kobo. Statuses as enums. `updated_at` via the `touch_updated_at()` trigger.
- Functions that change data run `security definer` with `set search_path = ''`, and `execute` is granted
  only to the role that should call them.
