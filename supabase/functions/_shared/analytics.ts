import { AuthContext } from './auth.ts'
import { fail, json } from './http.ts'
import { MOOD_SCALE } from './moods.ts'

export const RANGE_KEYS = ['7d', '30d', '90d', 'all'] as const
export type RangeKey = (typeof RANGE_KEYS)[number]

const RANGE_DAYS: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 }
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAY_MS = 86_400_000

const dateOf = (iso: string) => (iso || '').slice(0, 10)
const parseDate = (d: string) => new Date(`${d}T00:00:00Z`)
const addDays = (d: string, n: number) => new Date(parseDate(d).getTime() + n * DAY_MS).toISOString().slice(0, 10)
const mondayOf = (d: string) => addDays(d, -((parseDate(d).getUTCDay() + 6) % 7))
const shortLabel = (d: string) =>
  parseDate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const pct = (completed: number, expected: number) =>
  expected > 0 ? Math.round((completed / expected) * 1000) / 10 : null

function resolveRange(key: RangeKey, earliest: string | null): { start: string | null; end: string; days: number | null } {
  const end = new Date().toISOString().slice(0, 10)
  const days = RANGE_DAYS[key]
  if (days) return { start: addDays(end, -(days - 1)), end, days }
  return { start: earliest, end, days: earliest ? Math.round((parseDate(end).getTime() - parseDate(earliest).getTime()) / DAY_MS) + 1 : null }
}

function inRange(d: string, start: string | null, end: string): boolean {
  return d <= end && (start === null || d >= start)
}

function buildTrend(
  byDay: Map<string, { count: number; sum: number }>,
  start: string | null,
  end: string,
  granularity: 'daily' | 'weekly'
) {
  const series = []
  if (granularity === 'daily') {
    let current = start ?? end
    while (current <= end) {
      const entry = byDay.get(current)
      series.push({
        bucket_start: current,
        label: shortLabel(current),
        entries: entry?.count ?? 0,
        average_mood: entry ? Math.round((entry.sum / entry.count) * 100) / 100 : null,
      })
      current = addDays(current, 1)
    }
    return series
  }

  let current = mondayOf(start ?? end)
  while (current <= end) {
    const bucketEnd = addDays(current, 6)
    let count = 0
    let sum = 0
    for (const [day, entry] of byDay) {
      if (day >= current && day <= bucketEnd) {
        count += entry.count
        sum += entry.sum
      }
    }
    series.push({
      bucket_start: current,
      label: shortLabel(current),
      entries: count,
      average_mood: count ? Math.round((sum / count) * 100) / 100 : null,
    })
    current = addDays(current, 7)
  }
  return series
}

async function earliestRecordDate(auth: AuthContext): Promise<string | null> {
  const mood = await auth.client.from('mood_entry').select('entry_date')
    .eq('owner_id', auth.user.id).order('entry_date', { ascending: true }).limit(1)
  const log = await auth.client.from('habit_log').select('logged_date')
    .eq('owner_id', auth.user.id).order('logged_date', { ascending: true }).limit(1)
  const candidates = [mood.data?.[0]?.entry_date, log.data?.[0]?.logged_date]
    .filter(Boolean).map((v: string) => dateOf(v))
  return candidates.length ? candidates.sort()[0] : null
}

export async function summary(auth: AuthContext, rangeKey: RangeKey): Promise<Response> {
  const earliest = await earliestRecordDate(auth)
  const { start, end, days } = resolveRange(rangeKey, earliest)

  const moodRows = await auth.client.from('mood_entry')
    .select('mood_level, entry_date').eq('owner_id', auth.user.id)
  if (moodRows.error) return fail(500, 'Could not load analytics')
  const moods = (moodRows.data || []).filter((m) => inRange(dateOf(m.entry_date), start, end))

  const byDay = new Map<string, { count: number; sum: number }>()
  const distribution = new Map<number, number>()
  for (const m of moods) {
    const day = dateOf(m.entry_date)
    const entry = byDay.get(day) ?? { count: 0, sum: 0 }
    entry.count += 1
    entry.sum += m.mood_level
    byDay.set(day, entry)
    distribution.set(m.mood_level, (distribution.get(m.mood_level) ?? 0) + 1)
  }
  const moodTotal = moods.length
  const moodSum = [...byDay.values()].reduce((sum, e) => sum + e.sum, 0)
  const averageMood = moodTotal ? Math.round((moodSum / moodTotal) * 100) / 100 : null
  const granularity: 'daily' | 'weekly' = rangeKey === '7d' || rangeKey === '30d' ? 'daily' : 'weekly'

  const habitRows = await auth.client.from('habit')
    .select('id, name, category, frequency, is_active, created_at')
    .eq('owner_id', auth.user.id).eq('is_active', true)
    .order('created_at', { ascending: true })
  if (habitRows.error) return fail(500, 'Could not load analytics')
  const habits = habitRows.data || []

  const logRows = await auth.client.from('habit_log')
    .select('habit_id, logged_date, completed').eq('owner_id', auth.user.id)
  if (logRows.error) return fail(500, 'Could not load analytics')
  const logs = (logRows.data || []).filter((l) => inRange(dateOf(l.logged_date), start, end))

  let totalCompleted = 0
  let totalExpected = 0
  const habitItems = habits.map((habit) => {
    const createdDay = dateOf(habit.created_at)
    const habitStart = start ? (createdDay > start ? createdDay : start) : createdDay
    const spanDays = habitStart <= end
      ? Math.round((parseDate(end).getTime() - parseDate(habitStart).getTime()) / DAY_MS) + 1
      : 0
    const expected = spanDays > 0
      ? (habit.frequency === 'weekly' ? Math.max(1, Math.ceil(spanDays / 7)) : spanDays)
      : 0

    const own = logs.filter((l) => l.habit_id === habit.id && dateOf(l.logged_date) >= habitStart)
    let completed: number
    if (habit.frequency === 'weekly') {
      const buckets = new Set<number>()
      for (const l of own) {
        if (!l.completed) continue
        const bucket = Math.floor((parseDate(dateOf(l.logged_date)).getTime() - parseDate(habitStart).getTime()) / (7 * DAY_MS))
        if (bucket >= 0 && bucket < Math.max(expected, 1)) buckets.add(bucket)
      }
      completed = buckets.size
    } else {
      completed = new Set(own.filter((l) => l.completed).map((l) => dateOf(l.logged_date))).size
    }
    completed = expected ? Math.min(completed, expected) : completed
    totalCompleted += completed
    totalExpected += expected
    return {
      id: habit.id,
      name: habit.name,
      category: habit.category,
      frequency: habit.frequency,
      is_active: Boolean(habit.is_active),
      completed,
      expected,
      completion_rate_percent: pct(completed, expected),
    }
  })

  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0]
  for (const l of logs) {
    if (!l.completed) continue
    const d = parseDate(dateOf(l.logged_date))
    weekdayCounts[(d.getUTCDay() + 6) % 7] += 1
  }
  const maxWeekday = Math.max(...weekdayCounts)
  const mostActive = maxWeekday > 0 ? WEEKDAYS[weekdayCounts.indexOf(maxWeekday)] : null

  const activityByDay = new Map<string, number>()
  for (const l of logs) {
    if (!l.completed) continue
    const day = dateOf(l.logged_date)
    activityByDay.set(day, (activityByDay.get(day) ?? 0) + 1)
  }
  const activity = buildTrend(
    new Map([...activityByDay.entries()].map(([d, c]) => [d, { count: c, sum: 0 }])),
    start,
    end,
    granularity
  ).map((p) => ({ bucket_start: p.bucket_start, label: p.label, completed: p.entries }))

  // Plain summaries of recorded activity - never clinical interpretations.
  const insights: { kind: string; text: string }[] = []
  if (moodTotal === 0) {
    insights.push({ kind: 'recorded', text: 'No mood check-ins recorded in this period yet.' })
  } else {
    insights.push({
      kind: 'recorded',
      text: days
        ? `You recorded ${moodTotal} mood check-in${moodTotal === 1 ? '' : 's'} on ${byDay.size} of ${days} days.`
        : `You recorded ${moodTotal} mood check-ins on ${byDay.size} days.`,
    })
    if (averageMood !== null) {
      insights.push({ kind: 'recorded', text: `Your average recorded mood is ${averageMood} out of 5.` })
    }
  }
  if (habits.length === 0) {
    insights.push({ kind: 'recorded', text: 'You have no active habits in this period.' })
  } else if (totalExpected > 0) {
    insights.push({
      kind: 'recorded',
      text: `You completed ${totalCompleted} of ${totalExpected} expected habit opportunities (${pct(totalCompleted, totalExpected)}%).`,
    })
  }
  if (mostActive) {
    insights.push({ kind: 'recorded', text: `Most habit completions were recorded on ${mostActive}.` })
  }

  return json({
    insights,
    insights_note: 'These are simple summaries of your recorded activity, not clinical interpretations.',
    range: {
      key: rangeKey,
      start_date: start,
      end_date: end,
      days,
      trend_granularity: granularity,
      timezone_note: 'Calendar dates are UTC, matching the app\u2019s stored midnight-normalized dates.',
    },
    overview: {
      mood_entries: moodTotal,
      days_with_mood: byDay.size,
      active_habits: habits.length,
      habit_completion_rate_percent: pct(totalCompleted, totalExpected),
    },
    moods: {
      total_entries: moodTotal,
      days_with_entries: byDay.size,
      average_mood: averageMood,
      distribution: Object.keys(MOOD_SCALE).map(Number).sort((a, b) => b - a).map((level) => ({
        level,
        label: MOOD_SCALE[level].label,
        count: distribution.get(level) ?? 0,
      })),
      trend: buildTrend(byDay, start, end, granularity),
    },
    habits: {
      active_habits: habits.length,
      completed: totalCompleted,
      expected: totalExpected,
      completion_rate_percent: pct(totalCompleted, totalExpected),
      habits: habitItems,
      activity,
      by_weekday: WEEKDAYS.map((label, i) => ({ weekday: i, label, completed: weekdayCounts[i] })),
      most_active_weekday: mostActive,
    },
  })
}

export async function activityHistory(auth: AuthContext, rangeKey: RangeKey, page: number, pageSize: number): Promise<Response> {
  if (!Number.isInteger(page) || page < 1) return fail(422, 'page must be >= 1')
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50) return fail(422, 'page_size must be between 1 and 50')

  const earliest = await earliestRecordDate(auth)
  const { start, end } = resolveRange(rangeKey, earliest)

  const moodRows = await auth.client.from('mood_entry')
    .select('id, mood_label, note, entry_date').eq('owner_id', auth.user.id)
  const logRows = await auth.client.from('habit_log')
    .select('id, habit_id, notes, logged_date').eq('owner_id', auth.user.id).eq('completed', true)
  const habitRows = await auth.client.from('habit').select('id, name').eq('owner_id', auth.user.id)
  if (moodRows.error || logRows.error || habitRows.error) return fail(500, 'Could not load activity history')

  const habitNames = new Map((habitRows.data || []).map((h) => [h.id, h.name]))
  const items = [
    ...(moodRows.data || []).filter((m) => inRange(dateOf(m.entry_date), start, end)).map((m) => ({
      kind: 'mood' as const, id: m.id, date: dateOf(m.entry_date), label: m.mood_label, detail: m.note || '',
    })),
    ...(logRows.data || []).filter((l) => inRange(dateOf(l.logged_date), start, end)).map((l) => ({
      kind: 'habit' as const, id: l.id, date: dateOf(l.logged_date), label: habitNames.get(l.habit_id) || 'Habit', detail: l.notes || '',
    })),
  ].sort((a, b) => (a.date === b.date ? b.kind.localeCompare(a.kind) || b.id - a.id : b.date.localeCompare(a.date)))

  const total = items.length
  const slice = items.slice((page - 1) * pageSize, page * pageSize)
  return json({
    items: slice,
    total,
    page,
    page_size: pageSize,
    total_pages: total ? Math.ceil(total / pageSize) : 0,
  })
}
