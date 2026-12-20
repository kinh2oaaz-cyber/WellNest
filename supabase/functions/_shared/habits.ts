import { AuthContext } from './auth.ts'
import { fail, json } from './http.ts'
import { normalizeTrackingDate } from './moods.ts'

export const HABIT_CATEGORIES = ['Hydration', 'Sleep', 'Physical Activity', 'Mindfulness', 'Personal']
export const HABIT_FREQUENCIES = ['daily', 'weekly']

function habitOut(row: Record<string, unknown>) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    target_value: row.target_value,
    target_unit: row.target_unit,
    frequency: row.frequency,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

function logOut(row: Record<string, unknown>) {
  return {
    id: row.id,
    habit_id: row.habit_id,
    logged_date: row.logged_date,
    completed: row.completed,
    value: row.value,
    unit: row.unit,
    notes: row.notes,
    created_at: row.created_at,
  }
}

function validateHabit(body: Record<string, unknown>, partial = false): string | null {
  if (!partial || body.name !== undefined) {
    const name = String(body.name ?? '').trim()
    if (!name || name.length > 200) return 'Habit name is required (max 200 characters)'
  }
  if (!partial || body.category !== undefined) {
    if (!HABIT_CATEGORIES.includes(String(body.category))) {
      return `Invalid category. Must be one of: ${HABIT_CATEGORIES.join(', ')}`
    }
  }
  if (!partial || body.frequency !== undefined) {
    if (!HABIT_FREQUENCIES.includes(String(body.frequency ?? 'daily'))) {
      return `Invalid frequency. Must be one of: ${HABIT_FREQUENCIES.join(', ')}`
    }
  }
  if (body.target_value !== undefined && body.target_value !== null) {
    const value = Number(body.target_value)
    if (!Number.isInteger(value) || value < 0) return 'Target value must be a non-negative number'
  }
  return null
}

export function habitMeta(): Response {
  return json({ categories: HABIT_CATEGORIES, frequencies: HABIT_FREQUENCIES })
}

export async function createHabit(auth: AuthContext, body: Record<string, unknown>): Promise<Response> {
  const problem = validateHabit(body)
  if (problem) return fail(400, problem)
  const now = new Date().toISOString()
  const { data, error } = await auth.client
    .from('habit')
    .insert({
      owner_id: auth.user.id,
      name: String(body.name).trim(),
      description: body.description == null ? null : String(body.description).slice(0, 2000),
      category: String(body.category),
      target_value: body.target_value == null ? null : Number(body.target_value),
      target_unit: body.target_unit == null ? null : String(body.target_unit).slice(0, 50),
      frequency: String(body.frequency ?? 'daily'),
      is_active: body.is_active === undefined ? true : Boolean(body.is_active),
      created_at: now,
      updated_at: now,
    })
    .select()
    .single()
  if (error) return fail(500, 'Could not create the habit')
  return json({ ...habitOut(data), message: 'Habit created successfully' }, 201)
}

export async function listHabits(auth: AuthContext, url: URL): Promise<Response> {
  let query = auth.client.from('habit').select('*').eq('owner_id', auth.user.id)
  const isActive = url.searchParams.get('is_active')
  if (isActive !== null) query = query.eq('is_active', isActive === 'true')
  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) return fail(500, 'Could not load habits')
  return json({ habits: (data || []).map(habitOut), total: (data || []).length })
}

export async function getHabit(auth: AuthContext, id: number): Promise<Response> {
  const { data, error } = await auth.client
    .from('habit').select('*').eq('id', id).eq('owner_id', auth.user.id).maybeSingle()
  if (error) return fail(500, 'Could not load the habit')
  if (!data) return fail(404, 'Habit not found')
  return json(habitOut(data))
}

export async function updateHabit(auth: AuthContext, id: number, body: Record<string, unknown>): Promise<Response> {
  const problem = validateHabit(body, true)
  if (problem) return fail(400, problem)
  const patch: Record<string, unknown> = {}
  for (const key of ['name', 'description', 'category', 'target_value', 'target_unit', 'frequency', 'is_active']) {
    if (body[key] !== undefined) patch[key] = body[key]
  }
  if (Object.keys(patch).length === 0) return fail(400, 'No fields to update')
  patch.updated_at = new Date().toISOString()

  const { data, error } = await auth.client
    .from('habit').update(patch).eq('id', id).eq('owner_id', auth.user.id).select().maybeSingle()
  if (error) return fail(500, 'Could not update the habit')
  if (!data) return fail(404, 'Habit not found')
  return json({ ...habitOut(data), message: 'Habit updated successfully' })
}

export async function deleteHabit(auth: AuthContext, id: number): Promise<Response> {
  const owned = await auth.client
    .from('habit').select('id').eq('id', id).eq('owner_id', auth.user.id).maybeSingle()
  if (owned.error) return fail(500, 'Could not delete the habit')
  if (!owned.data) return fail(404, 'Habit not found')

  const logs = await auth.client.from('habit_log').delete().eq('habit_id', id).eq('owner_id', auth.user.id)
  if (logs.error) return fail(500, 'Could not delete the habit')
  const { error } = await auth.client.from('habit').delete().eq('id', id).eq('owner_id', auth.user.id)
  if (error) return fail(500, 'Could not delete the habit')
  return json({ message: 'Habit deleted successfully' })
}

export async function listAllLogs(auth: AuthContext, url: URL): Promise<Response> {
  let query = auth.client.from('habit_log').select('*').eq('owner_id', auth.user.id)
  const start = url.searchParams.get('start_date')
  const end = url.searchParams.get('end_date')
  if (start) {
    const s = normalizeTrackingDate(start)
    if (!s) return fail(400, 'Invalid start_date format. Use YYYY-MM-DD.')
    query = query.gte('logged_date', s)
  }
  if (end) {
    const e = normalizeTrackingDate(end)
    if (!e) return fail(400, 'Invalid end_date format. Use YYYY-MM-DD.')
    query = query.lt('logged_date', new Date(new Date(e).getTime() + 86400000).toISOString())
  }
  const { data, error } = await query.order('logged_date', { ascending: false })
  if (error) return fail(500, 'Could not load habit logs')
  return json({ logs: (data || []).map(logOut), total: (data || []).length })
}

export async function listHabitLogs(auth: AuthContext, id: number, url: URL): Promise<Response> {
  const habit = await auth.client
    .from('habit').select('id, name, target_value, target_unit').eq('id', id).eq('owner_id', auth.user.id).maybeSingle()
  if (habit.error) return fail(500, 'Could not load the habit')
  if (!habit.data) return fail(404, 'Habit not found')

  let query = auth.client.from('habit_log').select('*').eq('habit_id', id).eq('owner_id', auth.user.id)
  const start = url.searchParams.get('start_date')
  const end = url.searchParams.get('end_date')
  if (start) {
    const s = normalizeTrackingDate(start)
    if (!s) return fail(400, 'Invalid start_date format. Use YYYY-MM-DD.')
    query = query.gte('logged_date', s)
  }
  if (end) {
    const e = normalizeTrackingDate(end)
    if (!e) return fail(400, 'Invalid end_date format. Use YYYY-MM-DD.')
    query = query.lt('logged_date', new Date(new Date(e).getTime() + 86400000).toISOString())
  }
  const { data, error } = await query.order('logged_date', { ascending: false })
  if (error) return fail(500, 'Could not load habit logs')
  return json({
    habit_id: id,
    habit_name: habit.data.name,
    target_value: habit.data.target_value,
    target_unit: habit.data.target_unit,
    logs: (data || []).map(logOut),
    total: (data || []).length,
  })
}

export async function upsertHabitLog(auth: AuthContext, id: number, body: Record<string, unknown>): Promise<Response> {
  const habit = await auth.client
    .from('habit').select('id').eq('id', id).eq('owner_id', auth.user.id).maybeSingle()
  if (habit.error) return fail(500, 'Could not save the habit log')
  if (!habit.data) return fail(404, 'Habit not found')

  const loggedDate = normalizeTrackingDate(String(body.logged_date ?? ''))
  if (!loggedDate) return fail(400, 'Invalid date format. Use YYYY-MM-DD.')

  let value: number | null = null
  if (body.value !== undefined && body.value !== null) {
    value = Number(body.value)
    if (!Number.isInteger(value) || value < 0) return fail(400, 'Value must be a non-negative number')
  }
  const completed = Boolean(body.completed ?? false)
  const unit = body.unit == null ? null : String(body.unit).slice(0, 50)
  const notes = body.notes == null ? null : String(body.notes).slice(0, 2000)
  const now = new Date().toISOString()

  const existing = await auth.client
    .from('habit_log').select('id')
    .eq('owner_id', auth.user.id).eq('habit_id', id).eq('logged_date', loggedDate).maybeSingle()
  if (existing.error) return fail(500, 'Could not save the habit log')

  if (existing.data) {
    const { data, error } = await auth.client
      .from('habit_log')
      .update({ completed, value, unit, notes, updated_at: now })
      .eq('id', existing.data.id).eq('owner_id', auth.user.id)
      .select().single()
    if (error) return fail(500, 'Could not save the habit log')
    return json({ ...logOut(data), message: 'Habit log updated successfully' })
  }

  const { data, error } = await auth.client
    .from('habit_log')
    .insert({
      owner_id: auth.user.id,
      habit_id: id,
      logged_date: loggedDate,
      completed,
      value,
      unit,
      notes,
      created_at: now,
      updated_at: now,
    })
    .select().single()
  if (error) return fail(500, 'Could not save the habit log')
  return json({ ...logOut(data), message: 'Habit log created successfully' }, 201)
}
