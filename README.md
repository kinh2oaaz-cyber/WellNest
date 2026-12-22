# WellNest

**Feel better. Live better.**

WellNest is a global, AI-powered healthcare and wellness web platform for the general population. It brings everyday wellness information, self-care resources, personal tracking and AI-assisted health education together in one place.

> WellNest is educational. It is not a hospital, clinic or emergency service, and it does not diagnose, treat or prescribe.

## Mission

Make everyday wellness information and self-care tools accessible, understandable and useful to everyone.

## Vision

Build a trustworthy global digital wellness ecosystem where individuals can learn about their health, develop healthier habits, understand their wellbeing and access reliable educational resources.

## Production

| Service | URL / reference |
|---|---|
| Frontend (GitHub Pages) | https://kinh2oaaz-cyber.github.io/WellNest/ |
| Source repository | https://github.com/kinh2oaaz-cyber/WellNest |
| API (Supabase Edge Function) | https://rqizvnitbdovchdwzytf.supabase.co/functions/v1/api |
| Supabase project | `rqizvnitbdovchdwzytf` (region `eu-west-3`, PostgreSQL 17) |
| AI model | Groq `openai/gpt-oss-120b` (server-side only) |

## Architecture

```
Browser (React SPA on GitHub Pages)
   |  Supabase Auth JWT (Authorization: Bearer)
   v
Supabase
   |- Auth (email/password sessions)
   |- PostgreSQL (RLS on all personal tables)
   `- Edge Function "api" (TypeScript/Deno router)
          `- Groq API (key stored as an Edge Function secret)
```

- The browser only ever holds the **publishable** Supabase key and the signed-in user's token.
- **Row Level Security** enforces ownership in the database, not just in code.
- The Edge Function verifies every protected request with `auth.getUser()`.
- Deterministic emergency/crisis checks run before any model call.

A legacy **FastAPI** backend remains in `backend/` for local development and as a recovery reference. It is not part of the production path.

## Features

- **Public website** - Home, About, Explore, Contact and the Health Library.
- **Accounts** - Supabase Auth: registration, sign-in, sign-out, session handling and password-recovery UI.
- **Dashboard** - personalized overview built from real data.
- **Mood Tracker** - daily check-ins, notes, history, calendar and trends.
- **Healthy Habits** - habit CRUD, daily/weekly goals, progress logs and summaries.
- **Self-Care Center** - guided breathing (reduced-motion support), mindfulness, relaxation and stress-management activities.
- **Health Library** - 9 searchable, categorized articles with source attribution and medical disclaimers.
- **WellNest AI** - educational wellness assistant with medical safety guardrails, emergency/crisis handling and Health Library grounding.
- **Progress Analytics** - mood and habit summaries with charts, time filters, paginated activity history and plain-language insights.
- **Preventive wellness plan** - suggestions derived from your own records (each with a "why this suggestion" explanation), saveable or dismissible personal goals, and goal tracking.

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS v4, React Router, Lucide, Recharts, Supabase JS |
| Production backend | Supabase Edge Functions (TypeScript/Deno), Supabase Auth, PostgreSQL + RLS |
| Legacy backend | Python, FastAPI, SQLAlchemy, Pydantic |
| Database | PostgreSQL (Supabase) |
| AI | Groq API, server-side only |

## Repository Structure

```
wellnest/
├── .github/workflows/       # CI + GitHub Pages deployment
├── docs/                    # SECURITY, AI_SAFETY, SUPABASE, DEPLOYMENT, ENVIRONMENT, API, MIGRATION_PLAN
├── supabase/
│   ├── functions/api/       # Edge Function router
│   ├── functions/_shared/   # auth, safety, library, moods, habits, AI, analytics modules
│   └── tests/               # Edge analytics parity suite
├── backend/                 # legacy FastAPI app, Alembic migrations, pytest suites
├── frontend/                # React application
└── MASTER_SPECIFICATION.md
```

## Local Development

### Frontend

```powershell
cd frontend
npm install
# create frontend/.env.local with your public Supabase configuration
npm run dev
```

Public frontend variables: `VITE_API_ORIGIN`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (see `docs/ENVIRONMENT.md`). Never put secret keys there.

### Legacy backend (optional)

```powershell
cd backend
uv sync
# backend/.env: DATABASE_URL, SECRET_KEY, GROQ_API_KEY (server-side only)
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe seed_articles.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

## Testing

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests/ -q      # 58 legacy tests

cd frontend
npm run build                                       # TypeScript + production build
```

The Edge analytics parity suite is in `supabase/tests/edge_analytics_parity.py` (requires `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` in the environment).

## CI/CD

- `.github/workflows/ci.yml` runs the backend test suite (PostgreSQL service) and the frontend build on every push/PR.
- `.github/workflows/deploy-pages.yml` builds and deploys the frontend to GitHub Pages **only after CI succeeds** on `main`.

## Security and Privacy

See [docs/SECURITY.md](docs/SECURITY.md) and [docs/AI_SAFETY.md](docs/AI_SAFETY.md). Highlights: JWT verification on every protected request, RLS on all personal tables, no provider keys in the frontend, bounded AI input/rate limits, and no real user data in training.

## Documentation

- [Security](docs/SECURITY.md)
- [AI Safety](docs/AI_SAFETY.md)
- [Supabase](docs/SUPABASE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Environment Variables](docs/ENVIRONMENT.md)
- [API Reference](docs/API.md)
- [Migration Plan](docs/MIGRATION_PLAN.md)
- [Master Specification](MASTER_SPECIFICATION.md)

## AI Coding Assistance

This project was developed with AI coding assistance (OpenCode, an AI coding agent, alongside the project owner) for implementation, testing and documentation. All AI-assisted output was reviewed and verified by the project owner, who remains responsible for the final product.

## About this project

WellNest is an educational wellness platform focused on accessible, preventive self-care. It combines a source-attributed Health Library, personal mood and habit tracking, guided self-care activities and a safety-guarded AI assistant - with the goal of making everyday wellness information understandable and useful for everyone.
