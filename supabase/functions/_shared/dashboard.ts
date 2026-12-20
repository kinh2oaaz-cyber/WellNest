import { AuthContext } from './auth.ts'
import { fail, json } from './http.ts'

const DAY_MS = 86_400_000

export async function dashboard(auth: AuthContext): Promise<Response> {
  const now = new Date()
  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const todayEnd = new Date(todayStart.getTime() + DAY_MS)
  const mondayOffset = (todayStart.getUTCDay() + 6) % 7 // Monday = 0
  const weekStart = new Date(todayStart.getTime() - mondayOffset * DAY_MS)
  const weekEnd = new Date(weekStart.getTime() + 7 * DAY_MS)

  const habitsResult = await auth.client
    .from('habit')
    .select('id, frequency')
    .eq('owner_id', auth.user.id)
    .eq('is_active', true)
  if (habitsResult.error) return fail(500, 'Could not load dashboard data')
  const habits = habitsResult.data || []

  const logsResult = await auth.client
    .from('habit_log')
    .select('habit_id, logged_date')
    .eq('owner_id', auth.user.id)
    .eq('completed', true)
    .gte('logged_date', weekStart.toISOString())
    .lt('logged_date', weekEnd.toISOString())
  if (logsResult.error) return fail(500, 'Could not load dashboard data')
  const logs = logsResult.data || []

  let completed = 0
  for (const habit of habits) {
    const habitLogs = logs.filter((l) => l.habit_id === habit.id)
    const isDone =
      habit.frequency === 'weekly'
        ? habitLogs.length > 0
        : habitLogs.some((l) => new Date(l.logged_date) >= todayStart && new Date(l.logged_date) < todayEnd)
    if (isDone) completed += 1
  }

  const profile = await auth.client
    .from('profiles').select('full_name').eq('id', auth.user.id).maybeSingle()

  return json({
    status: 'ok',
    user: {
      id: auth.user.id,
      email: auth.user.email,
      full_name: profile.data?.full_name || auth.user.email,
    },
    stats: {
      active_habits: habits.length,
      habits_completed_today: completed,
      habits_remaining_today: Math.max(0, habits.length - completed),
    },
    message: 'Welcome to your WellNest dashboard',
  })
}
