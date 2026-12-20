import { AuthContext } from './auth.ts'
import { fail, json } from './http.ts'

export const MOOD_SCALE: Record<number, { label: string; icon: string; color: string }> = {
  5: { label: 'Very Happy', icon: '\u{1F60A}', color: '#8BC34A' },
  4: { label: 'Happy', icon: '\u{1F642}', color: '#4CAF50' },
  3: { label: 'Neutral', icon: '\u{1F610}', color: '#FFC107' },
  2: { label: 'Sad', icon: '\u{1F641}', color: '#FF9800' },
  1: { label: 'Very Sad', icon: '\u{1F622}', color: '#F44336' },
}

/** Tracking date = calendar date as written, stored as midnight UTC (M6/M7 policy). */
export function normalizeTrackingDate(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec((value || '').trim())
  if (!match) return null
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

export function moodOut(row: Record<string, unknown>) {
  return {
    id: row.id,
    mood_level: row.mood_level,
    mood_label: row.mood_label,
    note: row.note,
    entry_date: row.entry_date,
    created_at: row.created_at,
  }
}

export async function moodScale(): Promise<Response> {
  return json({
    scale: Object.entries(MOOD_SCALE)
      .map(([level, info]) => ({ level: Number(level), ...info }))
      .sort((a, b) => b.level - a.level),
  })
}

export async function createMood(auth: AuthContext, body: Record<string, unknown>): Promise<Response> {
  const level = Number(body.mood_level)
  if (!Number.isInteger(level) || level < 1 || level > 5) return fail(422, 'mood_level must be between 1 and 5')
  const entryDate = normalizeTrackingDate(String(body.entry_date ?? ''))
  if (!entryDate) return fail(400, 'Invalid date format. Use YYYY-MM-DD.')
  const info = MOOD_SCALE[level]
  const note = body.note == null ? null : String(body.note).slice(0, 2000)

  const existing = await auth.client
    .from('mood_entry')
    .select('id')
    .eq('owner_id', auth.user.id)
    .eq('entry_date', entryDate)
    .maybeSingle()
  if (existing.error) return fail(500, 'Could not save the mood entry')

  if (existing.data) {
    const { data, error } = await auth.client
      .from('mood_entry')
      .update({ mood_level: level, mood_label: info.label, note, entry_date: entryDate, updated_at: new Date().toISOString() })
      .eq('id', existing.data.id)
      .eq('owner_id', auth.user.id)
      .select()
      .single()
    if (error) return fail(500, 'Could not save the mood entry')
    return json({ ...moodOut(data), message: 'Mood entry updated successfully' })
  }

  const now = new Date().toISOString()
  const { data, error } = await auth.client
    .from('mood_entry')
    .insert({
      owner_id: auth.user.id,
      mood_level: level,
      mood_label: info.label,
      note,
      entry_date: entryDate,
      created_at: now,
      updated_at: now,
    })
    .select()
    .single()
  if (error) return fail(500, 'Could not save the mood entry')
  return json({ ...moodOut(data), message: 'Mood entry created successfully' }, 201)
}

export async function listMoods(auth: AuthContext, url: URL): Promise<Response> {
  let query = auth.client.from('mood_entry').select('*').eq('owner_id', auth.user.id)
  const start = url.searchParams.get('start_date')
  const end = url.searchParams.get('end_date')
  if (start) {
    const s = normalizeTrackingDate(start)
    if (!s) return fail(400, 'Invalid start_date format. Use YYYY-MM-DD.')
    query = query.gte('entry_date', s)
  }
  if (end) {
    const e = normalizeTrackingDate(end)
    if (!e) return fail(400, 'Invalid end_date format. Use YYYY-MM-DD.')
    const endExclusive = new Date(new Date(e).getTime() + 86400000).toISOString()
    query = query.lt('entry_date', endExclusive)
  }
  const { data, error } = await query.order('entry_date', { ascending: false })
  if (error) return fail(500, 'Could not load mood entries')
  return json({ entries: (data || []).map(moodOut), total: (data || []).length })
}

export async function getMood(auth: AuthContext, id: number): Promise<Response> {
  const { data, error } = await auth.client
    .from('mood_entry').select('*').eq('id', id).eq('owner_id', auth.user.id).maybeSingle()
  if (error) return fail(500, 'Could not load the mood entry')
  if (!data) return fail(404, 'Mood entry not found')
  return json(moodOut(data))
}

export async function updateMood(auth: AuthContext, id: number, body: Record<string, unknown>): Promise<Response> {
  const patch: Record<string, unknown> = {}
  if (body.mood_level != null) {
    const level = Number(body.mood_level)
    if (!Number.isInteger(level) || level < 1 || level > 5) return fail(422, 'mood_level must be between 1 and 5')
    patch.mood_level = level
    patch.mood_label = MOOD_SCALE[level].label
  }
  if (body.note !== undefined) patch.note = body.note == null ? null : String(body.note).slice(0, 2000)
  if (body.entry_date != null) {
    const entryDate = normalizeTrackingDate(String(body.entry_date))
    if (!entryDate) return fail(400, 'Invalid date format. Use YYYY-MM-DD.')
    patch.entry_date = entryDate
  }
  if (Object.keys(patch).length === 0) return fail(400, 'No fields to update')
  patch.updated_at = new Date().toISOString()

  const { data, error } = await auth.client
    .from('mood_entry').update(patch).eq('id', id).eq('owner_id', auth.user.id).select().maybeSingle()
  if (error) return fail(500, 'Could not update the mood entry')
  if (!data) return fail(404, 'Mood entry not found')
  return json({ ...moodOut(data), message: 'Mood entry updated successfully' })
}

export async function deleteMood(auth: AuthContext, id: number): Promise<Response> {
  const { data, error } = await auth.client
    .from('mood_entry').delete().eq('id', id).eq('owner_id', auth.user.id).select('id')
  if (error) return fail(500, 'Could not delete the mood entry')
  if (!data || data.length === 0) return fail(404, 'Mood entry not found')
  return json({ message: 'Mood entry deleted successfully' })
}
