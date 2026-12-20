# Supabase Integration

Status: **connected and deployed (Milestones 12-14).**
- Project `rqizvnitbdovchdwzytf` ("Wellnest", eu-west-3) is reached through the IPv4 session pooler with SSL.
- The existing Alembic history was applied (head `8f2691063977`), including the additive profiles/RLS and grant-hardening migrations.
- The `api` Edge Function is deployed and serves the Supabase-native API; CORS is restricted to the production frontend and local development origins.
- Supabase Auth is enabled for email/password; the React frontend uses it.
- RLS is enabled on all personal tables and the article table; verified with two real users (18/18 checks).
- API-role grants on the legacy `user`/`session` tables were revoked and RLS enabled there (verified: anon access now returns 42501).

The sections below remain the reference for connection methods and migration procedure.

## 1. Role of Supabase in WellNest

- **Supabase PostgreSQL** is the managed database for the existing SQLAlchemy models and Alembic migrations.
- The FastAPI backend connects **directly** to PostgreSQL. The Supabase Data API (PostgREST), `anon`/`service_role` keys and Row Level Security are therefore **not** part of the current data path. RLS would only matter if the frontend ever queried Supabase directly (it does not).
- Supabase Auth is **not** used. WellNest keeps its existing cookie/JWT session system.
- Supabase Edge Functions are an option for hosting backend logic in the future (see `docs/DEPLOYMENT.md`), but no migration is approved.

## 2. Connection methods

Supabase offers three ways to reach PostgreSQL. The right choice depends on your network and tooling:

| Method | Host / port | Use for | Notes |
|---|---|---|---|
| Direct connection | `db.<project-ref>.supabase.co:5432` | Local development on IPv6-capable networks | **IPv6 only**; fails on IPv4-only networks |
| Session pooler | `aws-0-<region>.pooler.supabase.com:5432` | **Recommended** for FastAPI + Alembic | IPv4 compatible, supports prepared statements and DDL |
| Transaction pooler | `aws-0-<region>.pooler.supabase.com:6543` | Short-lived serverless functions | Transaction-scoped; not recommended for Alembic migrations |

The username for pooled connections is `postgres.<project-ref>`.

## 3. SQLAlchemy URL format

Set `DATABASE_URL` locally in `backend/.env` (never in Git):

```
postgresql+psycopg2://postgres.<project-ref>:<url-encoded-password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
```

- The password must be URL-encoded (special characters such as `@`, `#`, `%`).
- `sslmode=require` enables TLS. Supabase requires SSL; do not disable verification in production.
- The backend normalizes an explicit `postgresql+psycopg://` prefix to `psycopg2`. A plain `postgresql://` URL also works with psycopg2 installed.

## 4. Pooling

The engine is configured in `backend/app/core/database.py` using:

| Setting | Default | Purpose |
|---|---|---|
| `DB_POOL_SIZE` | 5 | Persistent connections |
| `DB_MAX_OVERFLOW` | 10 | Temporary extra connections |
| `DB_POOL_RECYCLE_SECONDS` | 1800 | Recycle idle connections (pooler may close them) |
| `pool_pre_ping` | always on | Detects dead connections |

Guidance:
- Keep the pool **small** when connecting through the Supabase pooler (several instances × pool size can exhaust the plan's connection limit).
- If you use the **transaction pooler** (port 6543), use `NullPool` and avoid session-level features. The current code uses a normal pool, which is appropriate for the session pooler.

## 5. Migrations

Once the owner authorizes access and configures `DATABASE_URL` securely:

```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic current      # inspect current revision
.\.venv\Scripts\python.exe -m alembic upgrade head # apply pending migrations
.\.venv\Scripts\python.exe seed_articles.py        # idempotent content seed
```

Rules:
- **Never** run `alembic downgrade base`, drop tables, or reset the database.
- Take a Supabase backup/snapshot before the first migration.
- The seed script only inserts missing article slugs; it never overwrites or deletes.
- Existing user data must never be deleted or recreated.

## 6. Security

- Database password, JWT secret, `service_role` key and Groq key stay **server-side** in environment variables.
- Nothing database-related is exposed through Vite variables (`VITE_*` is public).
- Supabase's Data API should stay disabled (or RLS-protected) if it is not used.
- Use a dedicated database role with least privilege if the project later creates one.
- `.env` is git-ignored; `.env.example` contains placeholders only.

## 7. Verification checklist (after credentials are configured)

1. `alembic current` against Supabase returns the expected revision.
2. `alembic upgrade head` applies without destructive statements.
3. `seed_articles.py` reports the expected seeded/skipped counts.
4. Start FastAPI and confirm `/api/v1/health` and `/api/v1/articles` respond.
5. Register a test user, create a mood/habit/AI conversation, then delete them.
6. Confirm no other data was modified.
