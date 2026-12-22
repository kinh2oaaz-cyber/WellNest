/**
 * WellNest API Edge Function.
 *
 * A Supabase-native replacement for the FastAPI routes. The caller's JWT is
 * verified on every protected request, and RLS enforces ownership in the
 * database. No provider credentials ever reach the client.
 */
import { handleOptions, fail, json } from '../_shared/http.ts'
import { requireUser, supabaseUrl } from '../_shared/auth.ts'
import {
  createMood,
  deleteMood,
  getMood,
  listMoods,
  moodScale,
  updateMood,
} from '../_shared/moods.ts'
import {
  createHabit,
  deleteHabit,
  getHabit,
  habitMeta,
  listAllLogs,
  listHabitLogs,
  listHabits,
  updateHabit,
  upsertHabitLog,
} from '../_shared/habits.ts'
import { articleCategories, getArticle, listArticles } from '../_shared/articles.ts'
import { dashboard } from '../_shared/dashboard.ts'
import {
  chat,
  clearConversations,
  deleteConversation,
  getConversation,
  listConversations,
} from '../_shared/ai.ts'
import { activityHistory, RANGE_KEYS, RangeKey, summary } from '../_shared/analytics.ts'
import { deleteGoal, guidance, listGoals, saveGoal, updateGoal } from '../_shared/wellness.ts'

const intParam = (value: string | null): number => (value === null ? NaN : Number(value))

async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = await req.json()
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function parseRange(url: URL): RangeKey | null {
  const raw = url.searchParams.get('range') || '30d'
  return (RANGE_KEYS as readonly string[]).includes(raw) ? (raw as RangeKey) : null
}

// CORS: only the production frontend and local development origins.
// Authentication uses bearer tokens (no cookies), so this is defence in depth.
const ALLOWED_ORIGINS = (
  Deno.env.get('ALLOWED_ORIGINS') ||
  'https://kinh2oaaz-cyber.github.io,http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean)

function applyCors(req: Request, res: Response): Response {
  const origin = (req.headers.get('Origin') || '').replace(/\/$/, '')
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.headers.set('Access-Control-Allow-Origin', origin)
    res.headers.append('Vary', 'Origin')
  } else {
    // Non-browser clients are unaffected; browsers will block disallowed origins.
    res.headers.delete('Access-Control-Allow-Origin')
  }
  return res
}

async function handle(req: Request): Promise<Response> {
  const options = handleOptions(req)
  if (options) return options

  const url = new URL(req.url)
  const method = req.method

  // Normalize to the path used by the FastAPI routes: /api/v1/... or bare paths.
  // The platform may strip /functions/v1, so the path can look like
  // /api/api/v1/... (function name + API prefix). Strip repeated prefixes.
  let path = url.pathname.replace(/^.*?\/functions\/v1\/api/, '')
  path = path.replace(/^(?:\/api)+(?:\/v1)?/, '')
  path = path.replace(/\/+$/, '') || '/'

  // ---------------------------- Public routes ----------------------------
  if (method === 'GET' && path === '/health') {
    return json({ status: 'ok', service: 'wellnest-edge-api', message: 'WellNest API is running' })
  }
  if (method === 'GET' && path === '/articles/categories') return await articleCategories()
  if (method === 'GET' && path === '/articles') return await listArticles(url)
  const articleMatch = /^\/articles\/([^/]+)$/.exec(path)
  if (method === 'GET' && articleMatch) return await getArticle(decodeURIComponent(articleMatch[1]))

  // ---------------------------- Authentication ---------------------------
  const auth = await requireUser(req)
  if (!auth) return fail(401, 'Authentication required')

  // ---------------------------- Profile / account ------------------------
  if (method === 'GET' && path === '/users/me') {
    const profile = await auth.client.from('profiles').select('id, full_name, created_at').eq('id', auth.user.id).maybeSingle()
    if (profile.error) return fail(500, 'Could not load the profile')
    return json({
      id: auth.user.id,
      email: auth.user.email,
      full_name: profile.data?.full_name ?? null,
      created_at: profile.data?.created_at ?? null,
    })
  }
  if (method === 'DELETE' && path === '/users/me') {
    await auth.client.from('ai_message').delete().eq('owner_id', auth.user.id)
    await auth.client.from('ai_conversation').delete().eq('owner_id', auth.user.id)
    await auth.client.from('habit_log').delete().eq('owner_id', auth.user.id)
    await auth.client.from('habit').delete().eq('owner_id', auth.user.id)
    await auth.client.from('mood_entry').delete().eq('owner_id', auth.user.id)

    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const { createClient } = await import('npm:@supabase/supabase-js@2')
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    const { error } = await admin.auth.admin.deleteUser(auth.user.id)
    if (error) return fail(500, 'Could not delete the account')
    return json({ message: 'Account deleted' })
  }

  // ---------------------------- Dashboard --------------------------------
  if (method === 'GET' && path === '/dashboard') return await dashboard(auth)

  // ---------------------------- Moods ------------------------------------
  if (method === 'GET' && path === '/moods/scale') return await moodScale()
  if (method === 'POST' && path === '/moods') return await createMood(auth, await readBody(req))
  if (method === 'GET' && path === '/moods') return await listMoods(auth, url)
  const moodMatch = /^\/moods\/(\d+)$/.exec(path)
  if (moodMatch) {
    const id = Number(moodMatch[1])
    if (method === 'GET') return await getMood(auth, id)
    if (method === 'PUT') return await updateMood(auth, id, await readBody(req))
    if (method === 'DELETE') return await deleteMood(auth, id)
  }

  // ---------------------------- Habits -----------------------------------
  if (method === 'GET' && (path === '/habits/categories' || path === '/habits/frequencies')) {
    return habitMeta()
  }
  if (method === 'GET' && path === '/habits/logs') return await listAllLogs(auth, url)
  if (method === 'POST' && path === '/habits') return await createHabit(auth, await readBody(req))
  if (method === 'GET' && path === '/habits') return await listHabits(auth, url)
  const habitLogsMatch = /^\/habits\/(\d+)\/logs$/.exec(path)
  if (habitLogsMatch) {
    const id = Number(habitLogsMatch[1])
    if (method === 'GET') return await listHabitLogs(auth, id, url)
    if (method === 'POST') return await upsertHabitLog(auth, id, await readBody(req))
  }
  const habitMatch = /^\/habits\/(\d+)$/.exec(path)
  if (habitMatch) {
    const id = Number(habitMatch[1])
    if (method === 'GET') return await getHabit(auth, id)
    if (method === 'PUT') return await updateHabit(auth, id, await readBody(req))
    if (method === 'DELETE') return await deleteHabit(auth, id)
  }

  // ---------------------------- WellNest AI ------------------------------
  if (method === 'POST' && path === '/ai/chat') return await chat(auth, await readBody(req))
  if (method === 'GET' && path === '/ai/conversations') return await listConversations(auth)
  if (method === 'DELETE' && path === '/ai/conversations') return await clearConversations(auth)
  const conversationMatch = /^\/ai\/conversations\/(\d+)$/.exec(path)
  if (conversationMatch) {
    const id = Number(conversationMatch[1])
    if (method === 'GET') return await getConversation(auth, id)
    if (method === 'DELETE') return await deleteConversation(auth, id)
  }

  // ---------------------------- Wellness guidance ------------------------
  if (method === 'GET' && path === '/wellness/guidance') return await guidance(auth)
  if (method === 'GET' && path === '/wellness/goals') return await listGoals(auth)
  if (method === 'POST' && path === '/wellness/goals') return await saveGoal(auth, await readBody(req))
  const goalMatch = /^\/wellness\/goals\/(\d+)$/.exec(path)
  if (goalMatch) {
    const id = Number(goalMatch[1])
    if (method === 'PATCH' || method === 'PUT') return await updateGoal(auth, id, await readBody(req))
    if (method === 'DELETE') return await deleteGoal(auth, id)
  }

  // ---------------------------- Analytics --------------------------------
  if (method === 'GET' && path === '/analytics/summary') {
    const range = parseRange(url)
    if (!range) return fail(422, 'Invalid range. Use one of: 7d, 30d, 90d, all')
    return await summary(auth, range)
  }
  if (method === 'GET' && path === '/analytics/activity') {
    const range = parseRange(url)
    if (!range) return fail(422, 'Invalid range. Use one of: 7d, 30d, 90d, all')
    return await activityHistory(
      auth,
      range,
      intParam(url.searchParams.get('page') ?? '1'),
      intParam(url.searchParams.get('page_size') ?? '20')
    )
  }

  return fail(404, 'Not Found')
}

Deno.serve(async (req: Request) => applyCors(req, await handle(req)))
