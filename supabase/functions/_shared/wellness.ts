/**
 * Preventive wellness guidance, personal goals and data-driven insights.
 *
 * All suggestions are deterministic rules over the user's own records. They
 * are general wellness education - never a medical assessment or diagnosis.
 */
import { AuthContext } from './auth.ts'
import { fail, json } from './http.ts'

const DAY_MS = 86_400_000
const dateOf = (iso: string) => (iso || '').slice(0, 10)
const todayStr = () => new Date().toISOString().slice(0, 10)
const daysAgo = (n: number) => new Date(Date.now() - n * DAY_MS).toISOString().slice(0, 10)

const GOAL_STATUSES = ['active', 'completed', 'dismissed']

type Suggestion = {
  code: string
  title: string
  detail: string
  why: string
  priority: number
  articleSlugs: string[]
}

async function loadContext(auth: AuthContext) {
  const since = `${daysAgo(30)}T00:00:00Z`
  const [moods, habits, logs] = await Promise.all([
    auth.client.from('mood_entry').select('mood_level, entry_date').eq('owner_id', auth.user.id).gte('entry_date', since),
    auth.client.from('habit').select('id, category, frequency, is_active').eq('owner_id', auth.user.id),
    auth.client.from('habit_log').select('habit_id, logged_date, completed').eq('owner_id', auth.user.id).gte('logged_date', since),
  ])
  return { moods: moods.data || [], habits: habits.data || [], logs: logs.data || [] }
}

function buildSuggestions(
  moods: { mood_level: number; entry_date: string }[],
  habits: { id: number; is_active: boolean; frequency: string }[],
  logs: { completed: boolean }[]
): Suggestion[] {
  const suggestions: Suggestion[] = []
  const today = todayStr()
  const weekStart = daysAgo(6)

  if (!moods.some((m) => dateOf(m.entry_date) === today)) {
    suggestions.push({
      code: 'mood_checkin_today',
      title: 'Take one minute to check in with your mood',
      detail: 'Recording how you feel today makes it easier to notice patterns over time.',
      why: 'You have not recorded a mood entry today.',
      priority: 10,
      articleSlugs: ['understanding-mental-health'],
    })
  }

  const recent = moods.filter((m) => dateOf(m.entry_date) >= weekStart)
  const average = recent.length ? recent.reduce((sum, m) => sum + m.mood_level, 0) / recent.length : null
  if (average !== null && average <= 2.5 && recent.length >= 3) {
    suggestions.push({
      code: 'low_mood_selfcare',
      title: 'Make a little room for self-care',
      detail:
        'Short breathing or grounding exercises can be a gentle way to pause. If low mood persists or feels heavy, consider speaking with a qualified healthcare professional.',
      why: `Your recorded moods averaged ${average.toFixed(1)} out of 5 across your last ${recent.length} check-ins this week.`,
      priority: 20,
      articleSlugs: ['breathing-exercises-for-stress', 'understanding-mental-health'],
    })
  }

  const activeHabits = habits.filter((h) => h.is_active)
  if (activeHabits.length === 0) {
    suggestions.push({
      code: 'start_habit',
      title: 'Start with one small habit',
      detail: 'Choose something tiny and specific - for example a glass of water after waking up, or a two-minute stretch.',
      why: 'You do not have any active habits yet.',
      priority: 30,
      articleSlugs: ['physical-activity-everyday-health'],
    })
  } else {
    const expected = activeHabits.reduce(
      (sum, h) => sum + (h.frequency === 'weekly' ? Math.max(1, Math.ceil(30 / 7)) : 30),
      0
    )
    const completed = logs.filter((l) => l.completed).length
    if (expected > 0 && completed / expected < 0.4) {
      suggestions.push({
        code: 'make_habit_easier',
        title: 'Make your habit easier to keep',
        detail: 'Try a smaller target or a fixed time of day. Consistency matters more than intensity.',
        why: `You recorded ${completed} completions against about ${expected} expected opportunities over 30 days.`,
        priority: 40,
        articleSlugs: ['sleep-and-your-health'],
      })
    }
  }

  suggestions.push({
    code: 'preventive_reading',
    title: 'Learn something preventive today',
    detail: 'A short read about making the most of routine check-ups and staying up to date with preventive care.',
    why: 'Preventive education is part of your wellness plan.',
    priority: 90,
    articleSlugs: ['making-the-most-of-a-health-checkup'],
  })

  return suggestions
}

export async function guidance(auth: AuthContext): Promise<Response> {
  const { moods, habits, logs } = await loadContext(auth)
  const top = buildSuggestions(moods, habits, logs).sort((a, b) => a.priority - b.priority).slice(0, 4)

  const slugs = [...new Set(top.flatMap((s) => s.articleSlugs))]
  const articles = slugs.length
    ? await auth.client.from('article').select('slug, title').eq('is_published', true).in('slug', slugs)
    : { data: [] as { slug: string; title: string }[] }
  const articleMap = new Map((articles.data || []).map((a) => [a.slug, a.title]))

  const goals = await auth.client
    .from('wellness_goal').select('code, status').eq('owner_id', auth.user.id)
  const stateByCode = new Map((goals.data || []).map((g) => [g.code, g.status]))

  return json({
    suggestions: top.map((s) => ({
      code: s.code,
      title: s.title,
      detail: s.detail,
      why: s.why,
      state: stateByCode.get(s.code) || 'new',
      articles: s.articleSlugs
        .filter((slug) => articleMap.has(slug))
        .map((slug) => ({ slug, title: articleMap.get(slug) })),
    })),
    generated_at: new Date().toISOString(),
    disclaimer:
      'These are general wellness suggestions based on your recorded activity - not a medical assessment or diagnosis.',
  })
}

export async function listGoals(auth: AuthContext): Promise<Response> {
  const { data, error } = await auth.client
    .from('wellness_goal')
    .select('*')
    .eq('owner_id', auth.user.id)
    .order('created_at', { ascending: false })
  if (error) return fail(500, 'Could not load goals')
  return json({ goals: data || [], total: (data || []).length })
}

export async function saveGoal(auth: AuthContext, body: Record<string, unknown>): Promise<Response> {
  const code = String(body.code ?? '').trim()
  const title = String(body.title ?? '').trim()
  const detail = body.detail == null ? null : String(body.detail).slice(0, 1000)
  if (!/^[a-z0-9_]{2,60}$/.test(code)) return fail(400, 'A valid suggestion code is required')
  if (!title || title.length > 200) return fail(400, 'A goal title is required (max 200 characters)')

  const now = new Date().toISOString()
  // A previously dismissed goal can be saved again.
  const { data, error } = await auth.client
    .from('wellness_goal')
    .upsert(
      { owner_id: auth.user.id, code, title, detail, status: 'active', updated_at: now },
      { onConflict: 'owner_id,code' }
    )
    .select()
    .single()
  if (error) return fail(500, 'Could not save the goal')
  return json(data, 201)
}

export async function updateGoal(auth: AuthContext, id: number, body: Record<string, unknown>): Promise<Response> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (body.status !== undefined) {
    if (!GOAL_STATUSES.includes(String(body.status))) {
      return fail(400, `Invalid status. Must be one of: ${GOAL_STATUSES.join(', ')}`)
    }
    patch.status = String(body.status)
  }
  if (body.title !== undefined) {
    const title = String(body.title).trim()
    if (!title || title.length > 200) return fail(400, 'Invalid goal title')
    patch.title = title
  }
  const { data, error } = await auth.client
    .from('wellness_goal').update(patch).eq('id', id).eq('owner_id', auth.user.id).select().maybeSingle()
  if (error) return fail(500, 'Could not update the goal')
  if (!data) return fail(404, 'Goal not found')
  return json(data)
}

export async function deleteGoal(auth: AuthContext, id: number): Promise<Response> {
  const { data, error } = await auth.client
    .from('wellness_goal').delete().eq('id', id).eq('owner_id', auth.user.id).select('id')
  if (error) return fail(500, 'Could not delete the goal')
  if (!data || data.length === 0) return fail(404, 'Goal not found')
  return json({ message: 'Goal deleted' })
}
