# WellNest

**Feel better. Live better.**

WellNest is a global, AI-powered healthcare and wellness web platform for the general population. It brings everyday wellness information, self-care resources, personal tracking and AI-assisted health education together in one place.

> WellNest is educational. It is not a hospital, clinic or emergency service, and it does not diagnose, treat or prescribe.

## Mission

Make everyday wellness information and self-care tools accessible, understandable and useful to everyone.

## Vision

Build a trustworthy global digital wellness ecosystem where individuals can learn about their health, develop healthier habits, understand their wellbeing and access reliable educational resources.

## Features

- **Public website** - Home, About, Explore, Contact, Health Library.
- **Accounts** - registration, sign-in, sign-out with HttpOnly session cookies.
- **Dashboard** - personal overview and shortcuts.
- **Mood Tracker** - daily check-ins, notes, history, calendar and trends.
- **Healthy Habits** - create/edit/delete habits, daily or weekly goals, progress logs.
- **Self-Care Center** - guided breathing (with reduced-motion support), mindfulness, relaxation and stress-management activities.
- **Health Library** - searchable, categorized articles with source attribution, backed by the API.
- **WellNest AI** - educational wellness assistant with server-side Groq integration, deterministic emergency/crisis handling, and grounding in Health Library articles.
- **Progress Analytics** - mood and habit summaries with charts, time filters and activity history.

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS v4, React Router, Lucide, Recharts, Supabase JS |
| Backend (production direction) | Supabase Edge Functions (TypeScript/Deno), Supabase Auth, PostgreSQL with Row Level Security |
| Backend (legacy, kept for recovery) | Python, FastAPI, SQLAlchemy, Pydantic |
| Database | PostgreSQL (Supabase) |
| AI | Groq API (server-side only, via Supabase Edge Function secret) |

## Project Structure

```
wellnest/
├── AGENTS.md
├── MASTER_SPECIFICATION.md
├── README.md
├── .env.example
├── .github/workflows/        # CI + GitHub Pages deployment
├── docs/                     # SECURITY, AI_SAFETY, SUPABASE, DEPLOYMENT, ENVIRONMENT
├── backend/
│   ├── app/
│   │   ├── api/v1/           # auth, dashboard, moods, habits, articles, ai, analytics
│   │   ├── core/             # config, database models, security
│   │   ├── services/         # AI service and deterministic safety checks
│   │   └── main.py
│   ├── alembic/              # migrations
│   ├── tests/
│   └── seed_articles.py
└── frontend/
    └── src/
        ├── pages/            # all routed pages
        ├── hooks/
        ├── services/         # API URL helper
        └── index.css         # green-and-white design tokens
```

## Quick Start

### Backend

```powershell
cd backend
uv sync
# create backend/.env from .env.example and set DATABASE_URL / SECRET_KEY
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe seed_articles.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Visit http://localhost:5173

## Testing

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests/ -q
```

```powershell
cd frontend
npm run build
```

## Documentation

- [Security](docs/SECURITY.md)
- [AI Safety](docs/AI_SAFETY.md)
- [Supabase Integration](docs/SUPABASE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Environment Variables](docs/ENVIRONMENT.md)
- [Master Specification](MASTER_SPECIFICATION.md)

## Deployment Status

Supabase-native backend deployed: PostgreSQL migrated, RLS enabled, `api` Edge Function live, Supabase Auth integrated with the frontend. The React frontend is prepared for GitHub Pages (`VITE_BASE_PATH=/WellNest/`) but the repository has not been pushed yet. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [docs/MIGRATION_PLAN.md](docs/MIGRATION_PLAN.md).

> Development notes: the legacy FastAPI app in `backend/` remains available as a recovery reference and still passes its 58-test suite against the Supabase database.

## Hackathon

Developed for the STEM2Connect AI Hackathon 2026 - Primary Track: Healthcare.
