# WellNest Security Documentation

This document describes the security model actually implemented in the WellNest codebase. It is a description of current protections and known limitations, **not a security certification**.

## Supabase-native path (Milestone 12)

The production direction adds a second, Supabase-native stack alongside the legacy FastAPI backend:

- **Authentication:** Supabase Auth (email/password). The browser holds a JWT access token (1h) and a rotating refresh token; requests carry `Authorization: Bearer <token>`. Bearer tokens are not sent automatically by the browser, so classic CSRF does not apply; XSS is the primary threat and is mitigated by rendering AI content as text (no `dangerouslySetInnerHTML`). The Supabase client stores the session in browser storage - a documented trade-off of supabase-js.
- **Authorization:** PostgreSQL Row Level Security. Personal tables (`mood_entry`, `habit`, `habit_log`, `ai_conversation`, `ai_message`) require `owner_id = auth.uid()`; messages and logs additionally require the parent row to belong to the user; `article` is readable only when published; `profiles` is self-only. Verified with two real authenticated users (18/18 checks).
- **Edge Functions:** `api` verifies every protected request with `auth.getUser()` before touching data, and re-uses the user's JWT so RLS applies. The `service_role` key exists only inside the function runtime, never in the browser. CORS is restricted to the production frontend origin and local development origins (bearer-token auth means CORS is defence in depth, not the access control).
- **Grant hardening:** Supabase's default privileges gave `anon`/`authenticated` full access to all public tables. RLS protected the personal tables, but the legacy `user`/`session` tables had no RLS. Migration `8f2691063977` enables RLS on them (no policies => denied) and revokes unnecessary API-role grants. Verified: anonymous requests to those tables now return `42501 permission denied`, while published articles remain public.
- **Rate limiting:** Supabase Auth (GoTrue) enforces its own limits on authentication endpoints; the Edge AI endpoint uses a database-counted per-user limit shared across instances. The legacy FastAPI limiter is per-process (documented limitation).
- **AI:** the Groq key is a Supabase Edge Function secret. Deterministic emergency/crisis checks run before any model call (ported to TypeScript with identical rules).
- **Legacy:** the FastAPI backend remains available locally; its cookie-based session model (below) still applies to it.

WellNest is a wellness education platform. It is not a medical provider, and it does not diagnose, treat, or prescribe.

## 1. Authentication and sessions

- **Passwords** are hashed with bcrypt through `passlib` (`app/core/security.py`). Plaintext passwords are never stored or returned.
- **Password requirements** (registration): minimum 6 characters, maximum 72 characters (bcrypt's effective limit). Email must be a valid address (max 254 chars) and full name is required (max 200 chars). The 6-character minimum is a known weakness; 8+ with a strength check is recommended for production.
- **Session model**: on login/registration the backend creates a signed JWT (HS256, 30-minute expiry) and stores it as a server-side `session` row. The JWT itself is the session key.
- **Cookie**: `access_token`, `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=30m`, and `Secure` when `APP_ENV=production`. JavaScript can never read it.
- **Validation**: every protected endpoint resolves the user through `get_current_user`, which verifies the JWT signature/expiry, the user's existence/active status, and a matching non-expired server-side session row. A stolen-but-logged-out token stops working immediately.
- **Session revocation**: logout deletes the session row and the cookie. A new login deletes all previous sessions for that user (single active session per account).
- **Frontend**: the React app never reads `document.cookie` for authentication. Protected routes are gated by a server-side session check (`GET /api/v1/dashboard`); 401/403 redirects to sign-in, while network/5xx errors show a retry state instead of logging the user out.

### Known authentication limitations
- No multi-factor authentication.
- No password reset flow yet.
- No account lockout beyond the temporary rate limit.
- Session tokens are bearer tokens: anyone who obtains the cookie can act as the user until expiry or logout. HTTPS is mandatory in production.

## 2. Authorization and ownership

All personal resources are scoped to the authenticated user in every query:

| Resource | Rule |
|---|---|
| Mood entries | List/create/read/update/delete filtered by `user_id`; foreign IDs return 404 |
| Habits & habit logs | Filtered by `user_id`; foreign IDs return 404; logs require habit ownership |
| Dashboard | Current user's data only |
| AI conversations/messages | Every read/delete/chat scoped to `user_id`; foreign IDs return 404 |
| Analytics | All aggregates filtered by `user_id` |

404 is returned instead of 403 for other users' resources so their existence is not revealed. Ownership is covered by automated tests (`tests/test_ai.py`, `tests/test_analytics.py`, `tests/test_security.py`).

## 3. Cookies, CSRF and CORS

- **CSRF**: the session cookie is `SameSite=Lax`, so it is not sent on cross-site POST requests. All state-changing endpoints accept JSON bodies (not form posts), and CORS is restricted to configured origins. Together this makes classic CSRF attacks impractical. There is **no separate CSRF token**; if the deployment ever serves frontend and backend on different sites, `SameSite=None` would require one.
- **CORS**: `ALLOWED_ORIGINS` from environment. Credentials are enabled, so a wildcard is never allowed: `*` entries are discarded and an empty list disables cross-origin access.
- **Deployment requirement**: production must use HTTPS (`Secure` cookie + HSTS header are enabled when `APP_ENV=production`).

## 4. API protections

- **Input validation**: Pydantic/FastAPI validation, bounded AI message size and history, paginated endpoints with bounded `page_size`, validated enums for filters.
- **SQL injection**: all database access uses SQLAlchemy ORM expressions or bound parameters (including `ILIKE` search patterns).
- **Rate limiting**:
  - AI chat: database-counted per-user limit (default 10 messages/minute), shared across instances.
  - Auth (`/auth/login`, `/auth/register`): in-process limit per client IP + email (default 10 attempts/minute) to slow brute force. **Per-process only** - a multi-instance deployment should move this to shared storage (e.g. Redis).
- **Request-size limits**: AI input is capped (schema + configured limit); there is no global HTTP body-size limit - the reverse proxy should enforce one in production.
- **Security headers** on every response: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Content-Security-Policy: frame-ancestors 'none'`, and HSTS in production.
- **Error handling**: FastAPI returns generic `detail` messages; no stack traces or provider payloads are returned. Debug mode is not enabled.

## 5. Secrets and environment configuration

- Real secrets live only in `backend/.env`, which is git-ignored (`.gitignore` line `.env`). `.env.example` contains placeholders only.
- `GROQ_API_KEY` is read only by the backend (`app/core/config.py`) and is never sent to the frontend or embedded in the built bundle (verified by scanning source and `dist`).
- `SECRET_KEY` must be replaced in production: the application refuses to start with the placeholder when `APP_ENV=production`.
- No credentials are logged. AI request/response content is not logged.

## 6. Dependency audit

- `npm audit` (frontend, including dev dependencies): **0 vulnerabilities** at the time of this audit.
- Python: `pip-audit`/`safety` are not installed in the backend virtualenv, so an automated Python dependency audit was **not run**. Recommended: `uv add --dev pip-audit` (or run `pip-audit` in CI) and review results before deployment.

## 7. Privacy and data handling

- Stored personal data: account (email, name, password hash), mood entries, habits/logs, AI conversations and messages, sessions.
- Mood entries and AI conversations can be deleted by the user. Deleting a conversation deletes its messages; clearing history deletes all of them.
- AI conversations are **not** used for model training.
- **Not yet implemented** (required by the master specification): account deletion and personal data export. These should be added with the profile/preferences work.
- AI requests are sent to the Groq API; message content leaves the server for that purpose. Provider retention policies apply.

## 8. Known limitations

- No CSRF token (see section 3).
- Auth rate limiting is per-process.
- Password minimum length is 6.
- No MFA, password reset, account deletion or data export yet.
- `/api/v1/users/me` is a placeholder that returns no personal data; real profile handling is not implemented.
- Dependency auditing for Python is manual.
- No formal penetration test or certification has been performed.

## 9. Operational requirements

1. Serve over HTTPS and set `APP_ENV=production` (enables `Secure` cookies and HSTS).
2. Set a strong unique `SECRET_KEY` and a real `GROQ_API_KEY` server-side.
3. Restrict `ALLOWED_ORIGINS` to the real frontend origin.
4. Use a least-privilege database account.
5. Enforce a request body limit at the reverse proxy.
6. Rotate any credential that has ever been shared in plaintext.
7. Keep dependencies updated and run `npm audit` / `pip-audit` in CI.

## 10. Reporting

Security issues should be reported privately to the project maintainers. Please do not include real personal or medical data in reports.
