# Deployment Architecture and GitHub Pages

Status: **partially executed (Milestone 12).**
- Supabase PostgreSQL migrated, RLS enabled, Edge Function `api` deployed, Supabase Auth integrated with the React frontend (verified in the local browser against the live project).
- **Not done:** GitHub push and GitHub Pages publication (no GitHub credentials are configured locally), and production email/redirect settings.
- See `docs/MIGRATION_PLAN.md` for the full migration plan and `docs/ENVIRONMENT.md` for required variables.

The earlier preparation notes below are kept for reference.

## 1. Current architecture

| Layer | Technology | Can it run on... |
|---|---|---|
| Frontend | React + Vite (static build) | **GitHub Pages** (yes) |
| Backend API | FastAPI (Python, long-running server) | **GitHub Pages: no.** **Supabase: not directly** (no Python runtime for a persistent FastAPI process) |
| Database | PostgreSQL (Supabase) | Supabase (yes) |
| AI provider | Groq API, called server-side | Through the backend only |

GitHub Pages serves static files only. It cannot execute Python or hold a server process. Supabase provides PostgreSQL plus Edge Functions (Deno/TypeScript), Auth and Storage - it does not host a Python FastAPI app as-is.

## 2. Options

### Option A - Keep FastAPI (recommended short term)

- Frontend on GitHub Pages; FastAPI keeps its current code, tests and security model; database on Supabase.
- **Blocker:** FastAPI needs a runtime host. GitHub Pages cannot provide one, and the owner has excluded other hosting providers. Possible hosts would be a PaaS (excluded by policy), a container/VM, or a school/hackathon server.
- Cookie note: if the frontend (`github.io`) and API are on **different sites**, the `SameSite=Lax` session cookie will not be sent on cross-site requests. Fixing that requires `SameSite=None; Secure` **plus** CSRF protection - a security-relevant change that needs approval.

### Option B - Supabase-native backend

- Rewrite the backend as Supabase Edge Functions (Deno/TypeScript) + PostgreSQL, optionally RLS and Supabase Auth.
- **Pros:** fits GitHub + Supabase only; edge functions are serverless and can hold the Groq key.
- **Cons:** a full rewrite of ~10 API modules, auth/session logic and 58 backend tests; the existing Python security guarantees would need to be re-established; high risk of regressions.
- Auth migration alone is a major decision and is **not approved**.

### Recommendation

**Keep FastAPI and the existing authentication.** Prepare GitHub Pages for the frontend and Supabase for PostgreSQL now. A fully functional public deployment still needs a Python-capable API host; if that is impossible, the Edge Functions migration (Option B) must be approved as a separate milestone with a detailed plan. Do not migrate authentication casually.

## 3. GitHub Pages frontend preparation (done in this milestone)

- `frontend/vite.config.ts`: `base` comes from `VITE_BASE_PATH` (set to `/WellNest/` for a project site, `/` locally).
- `frontend/src/App.tsx`: `BrowserRouter` uses `basename` derived from `import.meta.env.BASE_URL`.
- `frontend/src/services/api.ts`: `VITE_API_ORIGIN` is prepended to every `/api/v1/...` request. Empty locally (Vite proxy), set to the backend origin in production.
- `frontend/public/404.html` + restore script in `index.html`: SPA deep links work on GitHub Pages.
- Sign-in/sign-up redirects use `BASE_URL` so they respect the repository sub-path.
- Assets (hero image, banner) are imported through Vite, so hashed URLs include the base path automatically. Fonts load from Google Fonts over HTTPS.

## 4. GitHub Actions

| Workflow | File | Trigger |
|---|---|---|
| CI (backend tests + frontend build) | `.github/workflows/ci.yml` | push / pull request |
| Deploy frontend to Pages | `.github/workflows/deploy-pages.yml` | **manual** (`workflow_dispatch`) until approved |

The Pages workflow is deliberately manual. Add the `push` trigger only after the owner approves public deployment.

## 5. GitHub Pages setup steps (owner)

1. Push the repository to `main` (currently there are no commits and no remote).
2. Repository **Settings → Pages → Source: GitHub Actions**.
3. Add repository variable `VITE_API_ORIGIN` (Settings → Secrets and variables → Actions → Variables) with the deployed API origin (no secrets - this value is public).
4. Add `https://kinh2oaaz-cyber.github.io` to the backend's `ALLOWED_ORIGINS`.
5. Run the "Deploy Frontend to GitHub Pages" workflow manually.

Expected URL: `https://kinh2oaaz-cyber.github.io/WellNest/`

Without a deployed API, the site loads but data features show honest error states - no mock data is used.

### Production frontend configuration

The production build reads its public configuration from the committed
`frontend/.env.production` (Supabase URL, publishable key and the Edge Function
origin). Only `VITE_BASE_PATH` is supplied by the workflow. No repository
variables are required, and no secret ever belongs in this file.

### Live deployment

https://kinh2oaaz-cyber.github.io/WellNest/ - deployed from `main` by
`.github/workflows/deploy-pages.yml` after CI succeeds.

### Password recovery (Supabase dashboard)

- **Site URL:** `https://kinh2oaaz-cyber.github.io/WellNest/` (configured)
- **Redirect allow-list:** includes `https://kinh2oaaz-cyber.github.io/WellNest/reset-password`, `/WellNest/**`,
  `http://localhost:5173/reset-password` and `http://localhost:5173/**` (configured)
- **SMTP:** configured fields exist but the SMTP host is still a placeholder, so reset emails cannot be
  delivered yet. Replace it with a real provider (e.g. `smtp.gmail.com` + a Gmail App Password, or a
  transactional email provider) under Authentication → Emails. Until then, email delivery is unverified.

## 6. Repository

- Local repository: branch `master`, **no commits yet**, **no remote configured**.
- `git ls-remote` against `https://github.com/kinh2oaaz-cyber/WellNest.git` returned no refs, i.e. the GitHub repository is reachable but currently empty.
- Recommended: `git branch -M main` before the first push so it matches GitHub and the workflows.
- **No commit or push has been made** - explicit permission is required.
