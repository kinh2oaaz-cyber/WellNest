# WellNest — AI Coding Agent Instructions

**Agent:** OpenCode  
**Model:** Nemotron 3.5 Lightning Free  
**Scope:** Milestone 1 — Project Foundation

This file documents the current state and instructions for the AI coding agent implementing WellNest.

## Current Milestone
**Milestone 1: Project Foundation**
- Initialize repository, configure React + Vite + TypeScript + Tailwind CSS
- Initialize FastAPI + SQLAlchemy + PostgreSQL
- Configure environment variables and .env.example
- Establish frontend ↔ backend connection with /api/v1/health endpoint
- No product features implemented yet

## Active Decisions (Milestone 1)
- Python env manager: `uv`
- Frontend package manager: `npm`
- Frontend icons: `lucide-react` (installed now)
- Charts: `recharts` (deferred to Analytics milestone)
- Version control: `git init`, no commits yet
- Database: PostgreSQL locally on Windows (install in progress)

## Project Structure (Milestone 1 target)
```
wellnest/
├── AGENTS.md              ← This file
├── README.md              ← Project overview
├── MASTER_SPECIFICATION.md ← Do not modify
├── .gitignore             ← Dependencies, env files, OS files
├── .env.example           ← Required env variables (populated during M1)
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── features/      ← Feature folders (deferred until their milestones)
│   │   │   ├── dashboard/
│   │   │   ├── mood/
│   │   │   ├── habits/
│   │   │   ├── ai/
│   │   │   ├── selfcare/
│   │   │   ├── library/
│   │   │   └── analytics/
│   │   ├── hooks/
│   │   ├── services/      ← API client module
│   │   ├── contexts/
│   │   ├── types/
│   │   └── styles/        ← Tailwind + design tokens
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── api/           ← Route endpoints (v1)
│   │   │   └── v1/
│   │   │       ├── endpoints/
│   │   │       │   └── health.py
│   │   │       └── router.py
│   │   ├── core/
│   │   │   ├── config.py  ← Pydantic settings
│   │   │   └── database.py ← SQLAlchemy engine/session
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py        ← FastAPI app setup
│   ├── tests/
│   └── requirements.txt
├── docs/
│   ├── SECURITY.md
│   ├── AI_SAFETY.md
│   └── API.md
└── scripts/
```

## Development Rules (from MASTER_SPECIFICATION.md §16)
1. Work incrementally — do not jump between milestones
2. Follow the approved architecture (separate frontend/backend, REST over /api/v1)
3. Use modular, reusable components
4. Maintain consistent design with WellNest color palette and typography
5. Use TypeScript appropriately
6. Validate frontend and backend inputs
7. Keep credentials in environment variables only
8. Follow security and healthcare safety requirements
9. Avoid unnecessary dependencies
10. Do not implement unrelated features (no diagnosis/booking/EHR etc.)
11. After each milestone: run frontend build, run backend tests, check API functionality
12. Report: what was implemented, files created/modified, dependencies installed, test results, what remains incomplete

## Files Created So Far (Milestone 1)
- `MASTER_SPECIFICATION.md` — project specification (source of truth, do not modify)
- `.gitignore` — standard git excludes
- `README.md` — project overview and quick start
- `AGENTS.md` — agent instructions

## Pending (Milestone 1)
- PostgreSQL installation and configuration
- `.env.example` with DATABASE_URL and other vars
- Frontend Vite + React + TypeScript + Tailwind setup
- FastAPI backend with SQLAlchemy and pydantic-settings
- `/api/v1/health` endpoint
- Frontend API client and backend connection verification
- Git commit (per user instruction: "do not create commits" — unless requested)

## Last Updated
Milestone 1 foundation setup in progress.