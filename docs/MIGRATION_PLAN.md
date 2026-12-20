# WellNest - Supabase-Native Migration Plan

Status: **plan only.** Nothing in this document has been executed. No authentication was migrated, no Supabase schema was changed, no Edge Function was deployed, and the FastAPI backend remains the running implementation.

Goal: move from `React + FastAPI + PostgreSQL` to `React (GitHub Pages) + Supabase (PostgreSQL, Auth, Edge Functions) + Groq`, with no feature loss and no weakened security.

## 1. Proposed architecture

```
Browser (React SPA on GitHub Pages, https://kinh2oaaz-cyber.github.io/WellNest/)
   │  Supabase JS client (publishable anon key + user JWT in Authorization header)
   ▼
Supabase
   ├── Auth (GoTrue)          email/password, JWT access + refresh tokens
   ├── PostgreSQL            existing tables + RLS
   └── Edge Functions (Deno) api-* functions
          │  server-side GROQ_API_KEY (Supabase secret)
          ▼
        Groq API
```

Key properties:
- The browser talks to Supabase with the **anon/publishable key** and the **user's access token**. The `service_role` key is never shipped.
- User data access is enforced by **RLS in PostgreSQL**, not only by frontend logic.
- The Groq key lives only in Edge Function secrets.
- No cookies cross sites, so the GitHub Pages / Edge Functions split avoids the `SameSite` problem. Auth uses bearer tokens (CSRF largely N/A; XSS becomes the primary threat).

## 2. Endpoint-by-endpoint migration map

Existing inventory: 32 router endpoints + `/api/v1/users/me` and `/api/v1/health`.

| Existing FastAPI endpoint | Supabase-native replacement | Mechanism |
|---|---|---|
| `POST /auth/register` | `supabase.auth.signUp()` (+ profile row) | Auth API; profile insert via trigger |
| `POST /auth/login` | `supabase.auth.signInWithPassword()` | Auth API |
| `POST /auth/logout` | `supabase.auth.signOut()` | Auth API (revokes refresh token) |
| `GET /users/me` | `supabase.auth.getUser()` / `profiles` select | Auth + RLS |
| session validation (`get_current_user`) | JWT verification in Edge Functions; `auth.uid()` in RLS | Built-in |
| `GET /dashboard/` | Edge Function `api-dashboard` (or RPC `dashboard_summary()`) | User JWT |
| `GET /moods/scale` | constant in `_shared/moods.ts` (or frontend constant) | No DB |
| `POST /moods/` | `mood_entry.upsert(..., { onConflict: 'user_id,entry_date' })` | RLS |
| `GET /moods/` | `mood_entry.select()` with date filters | RLS |
| `GET /moods/{id}` | select by id | RLS (foreign id -> empty -> 404) |
| `PUT /moods/{id}` | update by id | RLS |
| `DELETE /moods/{id}` | delete by id | RLS |
| `GET /habits/categories`, `/habits/frequencies` | constants in `_shared/habits.ts` | No DB |
| `POST /habits/`, `GET /habits/` | insert / select | RLS |
| `GET/PUT/DELETE /habits/{id}` | select / update / delete by id | RLS |
| `GET /habits/logs` | select logs with date filters | RLS |
| `GET /habits/{id}/logs` | select logs for owned habit | RLS + habit ownership |
| `POST /habits/{id}/logs` | upsert `(user_id, habit_id, logged_date)` | RLS + unique index |
| `GET /articles/categories` | SQL `group by category` or Edge Function | public read |
| `GET /articles`, `GET /articles/{slug}` | select with search/filter/pagination | RLS: published only |
| `POST /ai/chat` | Edge Function `api-ai-chat` | JWT + Groq secret |
| `GET /ai/conversations` | select conversations | RLS |
| `GET /ai/conversations/{id}` | select messages for owned conversation | RLS |
| `DELETE /ai/conversations/{id}` | delete conversation (messages cascade) | RLS |
| `DELETE /ai/conversations` | delete all for user | RLS |
| `GET /analytics/summary` | Edge Function or RPC `analytics_summary(range)` | User JWT |
| `GET /analytics/activity` | Edge Function or RPC `analytics_activity(...)` | User JWT |
| `GET /health` | Edge Function `api-health` | public |

Edge Function organization (recommended): one function per domain (`api-auth-helper` not needed, `api-dashboard`, `api-moods`, `api-habits`, `api-articles`, `api-ai-chat`, `api-analytics`) sharing a `_shared/` module, **or** a single `api` function with path routing. Recommendation: one `api` router function first (fewer cold starts, one CORS setup, one shared validation layer), split later if needed.

Validation: keep the same rules (categories, frequencies, target >= 0, pagination bounds, AI input/rate limits) in TypeScript plus database `CHECK` constraints where practical.

## 3. Authentication migration plan

Current system: custom bcrypt + HS256 JWT stored as an HttpOnly cookie, plus a server-side `session` table.

Target: Supabase Auth (GoTrue), email/password, JWT access token + rotating refresh token.

Steps:
1. Enable the Email provider; configure confirmation settings (recommend requiring email confirmation in production) and SMTP.
2. Create `public.profiles (id uuid primary key references auth.users(id) on delete cascade, full_name text, created_at ...)`.
3. Migrate existing `user` rows by email into `auth.users`, and copy `full_name` into `profiles`.
   - **Password hashes:** Supabase's supported import path must be verified. If bcrypt hash import is not supported, existing users must reset their password on first login. This is a product decision for the owner.
   - Never copy `hashed_password` into the browser or logs.
4. Dual-run: FastAPI keeps working while the Supabase path is validated.
5. Frontend: replace the `GET /dashboard` guard with `supabase.auth.getSession()` / `onAuthStateChange`; protected routes wait for the session.
6. Decommission the `session` table and custom auth only after parity (separate approved step).

CSRF: with bearer tokens in `Authorization`, classic CSRF does not apply (the browser does not attach the token automatically). If tokens are ever stored in cookies instead, `SameSite=None; Secure` plus CSRF tokens would be required. Frontend token storage (supabase-js default) and XSS mitigations must be documented.

## 4. Database and RLS design

Keep existing tables and data. Additive changes only:

```sql
-- Profiles (new)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

-- user_id columns become uuid referencing auth.users(id)
-- (current integer user_id must be mapped during migration - see risks)

alter table public.mood_entry       enable row level security;
alter table public.habit            enable row level security;
alter table public.habit_log       enable row level security;
alter table public.ai_conversation  enable row level security;
alter table public.ai_message      enable row level security;
alter table public.article         enable row level security;
alter table public.profiles        enable row level security;
```

Representative policies:

```sql
-- Own rows only (repeat for mood_entry, habit, habit_log, ai_conversation)
create policy "own rows - select" on public.mood_entry
  for select using (auth.uid() = user_id);
create policy "own rows - insert" on public.mood_entry
  for insert with check (auth.uid() = user_id);
create policy "own rows - update" on public.mood_entry
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows - delete" on public.mood_entry
  for delete using (auth.uid() = user_id);

-- Messages must belong to an owned conversation
create policy "own messages - select" on public.ai_message
  for select using (
    auth.uid() = user_id and exists (
      select 1 from public.ai_conversation c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

-- Profiles
create policy "own profile" on public.profiles
  for select using (auth.uid() = id);

-- Articles: public read of published only
create policy "published articles are public" on public.article
  for select using (is_published = true);
```

Notes:
- `service_role` bypasses RLS - it must never reach the browser.
- Foreign-key constraints should be added (`habit_log.habit_id -> habit.id on delete cascade`, `ai_message.conversation_id -> ai_conversation.id on delete cascade`) after checking for orphans.
- RLS must be tested with **two or more real users** (SQL tests using `set local role authenticated; set local request.jwt.claims = '{"sub":"<uuid>"}'` or pgTAP). Never test only the owner.

## 5. AI integration and safety design

- `api-ai-chat` Edge Function:
  1. Verify the JWT (`supabase.auth.getUser`) - reject 401.
  2. Rate limit by counting the user's messages in the last minute (same DB-based approach, works across instances).
  3. **Port `app/services/ai_safety.py` to TypeScript verbatim** in `_shared/safety.ts`, including the same regexes, templates and educational exemptions. The 15 Python safety test vectors become golden tests that must produce identical results.
  4. Retrieve published articles by the same term scoring; references come only from returned rows.
  5. Call Groq with `fetch` and `Deno.env.get('GROQ_API_KEY')`; 30s timeout; map failures to 503/502 exactly as today.
  6. Store user and assistant messages only on success (same transaction semantics); persist references JSON.
- Never log message content. Never return provider errors or keys.
- System prompt stays the same (`_shared/prompt.ts`), including diagnosis/dosage/emergency/crisis rules.

## 6. Test migration plan

Current 58 tests: 29 AI, 13 analytics, 16 security.

| Test area | Reuse | Rewrite |
|---|---|---|
| Safety unit tests (15 vectors) | Assertions/logic reusable as golden cases | Run in Deno against the TS port |
| AI API (chat, continuation, ownership, deletion, validation, rate limit, provider failure) | Test intent and expected status codes | Replace FastAPI TestClient + monkeypatch with Edge Function HTTP calls + a mock Groq server/env |
| Analytics (13) | Fixtures and expected calculations | Same fixtures through RPC/Edge Function |
| Security (16) | Scenarios | Cookies -> JWT; cross-user tests via two real sessions |
| NEW | - | RLS policy tests (multi-user), JWT missing/invalid/expired, anon access to articles, forbidden direct table access, CORS, Edge Function secrets never returned |
| NEW | - | Parity tests: same seeded data through FastAPI and Edge Functions, compare JSON responses |

Local integration testing: `supabase start` (Docker) + `supabase functions serve`, run in CI with a Postgres service. FastAPI tests stay until cutover.

## 7. Risks, limitations and costs to verify

Risks:
- **Auth migration**: bcrypt hash compatibility, existing 5+ dev users, session invalidation, email confirmation, SMTP limits.
- **RLS mistakes** could expose data - mitigated only by thorough multi-user policy tests and review.
- **Safety-check port** could subtly change behavior - mitigated by golden vectors and differential testing.
- **integer -> uuid user_id migration** touches every user-owned table; requires a backup and a carefully tested data migration (add new column, backfill by email, verify, switch, keep old column until parity).
- `analysis`/aggregation in SQL must reproduce weekly buckets, habit creation-date expectations and UTC date rules exactly.
- Function timeouts/cold starts may affect long AI calls (Groq calls plus DB).

Costs/limits to verify on the owner's Supabase plan: database size, Edge Function invocations, egress, Auth MAU, project pausing on free tier, and Groq usage limits.

Other limitations: Deno/TypeScript rewrite of all business logic; larger maintenance surface during dual-run; GitHub Pages remains static.

## 8. Estimated implementation phases

| Phase | Work | Exit criteria |
|---|---|---|
| 0 | Owner enables Supabase access, sets secrets, confirms plan | Credentials configured locally, never in chat |
| 1 | Connect Alembic to Supabase; apply existing migrations + seed | `alembic current` = head, no destructive ops |
| 2 | Add profiles + RLS + FK constraints (additive migration) | RLS tests with two users pass |
| 3 | Edge Functions: `_shared`, health, articles, dashboard | Public/self endpoints at parity |
| 4 | Moods + habits | CRUD/log parity tests pass |
| 5 | Analytics (RPC/functions) | Numbers match FastAPI for identical fixtures |
| 6 | AI: safety port, Groq secret, chat | Golden safety vectors match 100% |
| 7 | Supabase Auth + frontend session swap | Sign-in/up/out and guards work |
| 8 | Full parity suite, dual-run, cutover plan | All mapped tests green |
| 9 | Decommission FastAPI (separate approval) | Owner approves |

## 9. Exact owner actions required

1. Decide and approve this plan (especially Supabase Auth migration and password-reset policy).
2. Provide `SUPABASE_URL` and the publishable/anon key for the frontend (public values) via local env; **never** paste the `service_role` key, DB password or JWT secret in chat.
3. Configure `DATABASE_URL` for Supabase in `backend/.env` when ready for migration validation (session pooler, `sslmode=require`).
4. Run `supabase login` / `supabase link` (or provide an access token locally) and authorize creating Edge Functions and RLS policies.
5. Set `GROQ_API_KEY` as a Supabase secret yourself (`supabase secrets set ...`), not in chat.
6. Confirm the Supabase plan limits and whether Edge Functions are included.
7. Approve the `user_id` integer -> uuid migration strategy and a backup step.
8. Keep the FastAPI implementation until parity is approved.

Stop point: awaiting approval before any implementation.
