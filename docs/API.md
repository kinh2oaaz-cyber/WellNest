# WellNest API Reference

Two implementations share the same routes:

- **Production (Supabase-native):** `https://rqizvnitbdovchdwzytf.supabase.co/functions/v1/api` - Edge Function router in `supabase/functions/api/index.ts`.
- **Legacy (FastAPI):** `http://localhost:8000/api/v1` - kept for local development and recovery.

Path note for the Edge Function: the deployed URL already includes `/api`, so a request to `.../functions/v1/api/api/v1/moods` is normalized to `/moods`. Both `/api/v1/...` and bare paths are accepted.

## Authentication

| Implementation | Mechanism |
|---|---|
| Edge Function (production) | Supabase Auth JWT in `Authorization: Bearer <access_token>`; verified with `auth.getUser()` on every protected route |
| FastAPI (legacy) | HttpOnly `access_token` cookie backed by a server-side session row |

The browser uses only the Supabase **publishable** key. Never send a secret/service-role key to a client.

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | public | Service status |
| GET | `/articles` | public | List published articles (`search`, `category`, `featured`, `page`, `page_size`) |
| GET | `/articles/categories` | public | Categories with published counts |
| GET | `/articles/{slug}` | public | Article detail (published only; 404 otherwise) |
| GET | `/users/me` | required | Current profile (Edge) / placeholder (legacy) |
| DELETE | `/users/me` | required | Delete account and personal data (Edge) |
| GET | `/dashboard` | required | Habit/mood overview for the current user |
| GET | `/moods/scale` | required | Mood scale definitions |
| POST | `/moods/` | required | Create or update the daily mood entry |
| GET | `/moods/` | required | Mood history (`start_date`, `end_date`) |
| GET | `/moods/{id}` | required | Single mood entry |
| PUT | `/moods/{id}` | required | Update mood entry |
| DELETE | `/moods/{id}` | required | Delete mood entry |
| GET | `/habits/categories` | required | Valid habit categories |
| GET | `/habits/frequencies` | required | Valid habit frequencies |
| POST | `/habits/` | required | Create habit |
| GET | `/habits/` | required | List habits (`is_active`) |
| GET | `/habits/{id}` | required | Single habit |
| PUT | `/habits/{id}` | required | Update habit |
| DELETE | `/habits/{id}` | required | Delete habit and its logs |
| GET | `/habits/logs` | required | All habit logs (`start_date`, `end_date`) |
| GET | `/habits/{id}/logs` | required | Logs for one habit |
| POST | `/habits/{id}/logs` | required | Create/update the daily log (upsert) |
| POST | `/ai/chat` | required | Send a message (`message`, optional `conversation_id`) |
| GET | `/ai/conversations` | required | List own conversations |
| GET | `/ai/conversations/{id}` | required | Own conversation with messages |
| DELETE | `/ai/conversations/{id}` | required | Delete own conversation and messages |
| DELETE | `/ai/conversations` | required | Clear all own history |
| GET | `/analytics/summary` | required | `range=7d\|30d\|90d\|all` aggregates plus plain-language `insights` |
| GET | `/analytics/activity` | required | Paginated activity (`range`, `page`, `page_size`) |
| GET | `/wellness/guidance` | required | Preventive wellness suggestions with reasons and article links |
| GET | `/wellness/goals` | required | List the user's saved wellness goals |
| POST | `/wellness/goals` | required | Save a suggestion as a goal (`code`, `title`, `detail`) |
| PATCH/PUT | `/wellness/goals/{id}` | required | Update goal status (`active`, `completed`, `dismissed`) |
| DELETE | `/wellness/goals/{id}` | required | Delete a goal |

## Conventions

- **Ownership:** all personal data is scoped to the authenticated user. Other users' resources return `404` (not `403`) so their existence is not revealed.
- **Validation errors:** `422` for schema/type problems, `400` for invalid values, `401` when unauthenticated, `403` only from the database layer, `404` for missing/unowned resources, `429` for rate limits, `502/503` for AI provider failures.
- **AI responses:** `{conversation_id, title, user_message, assistant_message, references[], safety}`. `references` come only from real retrieved published articles.
- **Charts/analytics:** UTC calendar dates, matching stored midnight-normalized dates. `insights` are simple summaries of recorded activity (`insights_note` clarifies they are not clinical interpretations).
- **Wellness guidance:** suggestions are deterministic rules over the user's own records and state a reason. They are general education, not a medical assessment.

## Examples

```bash
# Public
curl https://rqizvnitbdovchdwzytf.supabase.co/functions/v1/api/api/v1/articles

# Authenticated
curl -H "Authorization: Bearer $ACCESS_TOKEN" \
  https://rqizvnitbdovchdwzytf.supabase.co/functions/v1/api/api/v1/dashboard
```
