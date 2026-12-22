# Environment Variable Reference

No real values are listed here. `backend/.env` is git-ignored; `.env.example` contains placeholders only.

Frontend `VITE_*` variables are **public** (embedded in the bundle). Never put secrets in them.

With the Supabase-native architecture, authentication for the frontend uses the Supabase publishable (anon) key - a public key - and API calls carry the user's access token. The Groq key is a **Supabase Edge Function secret**, never a local frontend variable.

## Backend (`backend/.env`)

| Name | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL SQLAlchemy URL (`postgresql+psycopg2://user:password@host:port/dbname`); add `?sslmode=require` for Supabase |
| `DB_POOL_SIZE` | Connection pool size (default 5) |
| `DB_MAX_OVERFLOW` | Extra temporary connections (default 10) |
| `DB_POOL_RECYCLE_SECONDS` | Recycle connections after N seconds (default 1800) |
| `SECRET_KEY` | JWT signing secret; must be strong and unique in production |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins of the frontend |
| `APP_ENV` | `development` or `production` |
| `AUTH_RATE_LIMIT_PER_MINUTE` | Login/registration attempts per IP + email per minute |
| `AI_PROVIDER` | `groq` (default) or `dxgpt` |
| `DXGPT_API_KEY` | DxGPT (Azure APIM) subscription key, server-side only |
| `DXGPT_API_BASE_URL` | DxGPT API base URL |
| `GROQ_API_KEY` | Groq API key (server-side only) |
| `AI_MODEL` | Groq model ID |
| `AI_API_BASE_URL` | Groq API base URL |
| `AI_TIMEOUT_SECONDS` | Provider request timeout |
| `AI_MAX_INPUT_CHARS` | Maximum user message length |
| `AI_MAX_HISTORY_MESSAGES` | Maximum history sent to the model |
| `AI_RATE_LIMIT_PER_MINUTE` | AI messages per user per minute |
| `AI_MAX_MESSAGES_PER_CONVERSATION` | Conversation size cap |
| `AI_MAX_CONVERSATIONS` | Stored conversation cap per user |
| `AI_MAX_OUTPUT_TOKENS` | Reply token cap |
| `FRONTEND_URL` | Frontend origin (informational) |

## Frontend (build-time, public)

| Name | Purpose |
|---|---|
| `VITE_API_ORIGIN` | API origin (Supabase Edge Function URL in production; empty locally for the Vite proxy) |
| `VITE_BASE_PATH` | Deployment base path (e.g. `/WellNest/` for GitHub Pages; `/` locally) |
| `VITE_SUPABASE_URL` | Supabase project URL (public) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable/anon key (public by design; never the secret/service key) |

Production values for the three frontend variables are committed in `frontend/.env.production` (public values only). Locally use `frontend/.env.local`. `VITE_BASE_PATH` is supplied by the Pages workflow (`/WellNest/`).

### Supabase Edge Function secrets (server-side only)

| Name | Purpose |
|---|---|
| `GROQ_API_KEY` | Groq key used only inside the Edge Function |

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and JWT settings are provided automatically to Edge Functions by the platform; they must never be copied into frontend variables.

## GitHub Actions

No repository variables or secrets are required: the frontend build uses `frontend/.env.production`, and the backend legacy suite uses a local PostgreSQL service defined in `ci.yml`.

## Handling

- `backend/.env` is ignored by Git (`.gitignore`).
- Never commit `.env` files, the Supabase database password, the `service_role` key, the JWT secret, or the Groq key.
- Rotate any credential that has ever been shared in plaintext.
