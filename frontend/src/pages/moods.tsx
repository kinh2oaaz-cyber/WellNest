import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Angry, Frown, Laugh, Meh, Smile } from 'lucide-react'
import { apiFetch } from '../services/api'

// Mood scale definitions matching backend
const MOOD_SCALE = [
  { level: 5, label: 'Very Happy', Icon: Laugh, color: '#8BC34A' },
  { level: 4, label: 'Happy', Icon: Smile, color: '#4CAF50' },
  { level: 3, label: 'Neutral', Icon: Meh, color: '#FFC107' },
  { level: 2, label: 'Sad', Icon: Frown, color: '#FF9800' },
  { level: 1, label: 'Very Sad', Icon: Angry, color: '#F44336' },
]

export const Moods = () => {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'checkin' | 'history' | 'calendar' | 'trends'>('checkin')
  const [user, setUser] = useState<string | null>(null)
  const [entries, setEntries] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Check-in form state
  const [selectedMood, setSelectedMood] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [entryDate, setEntryDate] = useState<string | null>(null)

  // Edit form state
  const [editingEntryId, setEditingEntryId] = useState<number | null>(null)
  const [editingMood, setEditingMood] = useState<number | null>(null)
  const [editingNote, setEditingNote] = useState('')
  const [editingDate, setEditingDate] = useState<string | null>(null)

  // Calendar state
  const [calendarDate, setCalendarDate] = useState<Date>(new Date())

  // Check authentication and load data
  useEffect(() => {
    const init = async () => {
      try {
        const response = await apiFetch(('/api/v1/dashboard'), { credentials: 'include' })
        if (!response.ok) {
          navigate('/signin', { replace: true })
          return
        }
        const data = await response.json()
        setUser(data.user?.full_name || 'Wellness')
        loadEntries()
      } catch (err) {
        navigate('/signin', { replace: true })
      }
    }
    init()
  }, [navigate])

  // Load mood entries
  const loadEntries = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiFetch(('/api/v1/moods/'), { credentials: 'include' })
      if (response.ok) {
        const data = await response.json()
        setEntries(data.entries || [])
      } else {
        setError('Failed to load mood entries')
      }
    } catch (err) {
      setError('Network error loading mood entries')
    }
    setLoading(false)
  }

  // Create or update mood entry
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const isEditing = editingEntryId !== null
    const moodLevel = isEditing ? editingMood : selectedMood
    const noteVal = isEditing ? editingNote : note
    const dateVal = isEditing ? editingDate : entryDate

    if (moodLevel === null) {
      setError('Please select a mood')
      return
    }
    if (!dateVal) {
      setError('Please select a date')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const response = await apiFetch((`/api/v1/moods/${isEditing ? editingEntryId : ''}`), {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          mood_level: moodLevel,
          note: noteVal || undefined,
          entry_date: dateVal,
        }),
      })

      if (response.ok) {
        await loadEntries()
        if (isEditing) {
          setEditingEntryId(null)
          setEditingMood(null)
          setEditingNote('')
          setEditingDate(null)
        } else {
          setSelectedMood(null)
          setNote('')
          setEntryDate(null)
        }
        setError(null)
      } else {
        const errData = await response.json()
        setError(errData.detail || `Failed to ${isEditing ? 'update' : 'save'} mood entry`)
      }
    } catch (err) {
      setError(`Network error ${isEditing ? 'updating' : 'saving'} mood entry`)
    }
    setLoading(false)
  }

  // Delete mood entry
  const handleDelete = async (id: number) => {
    if (!confirm('Delete this mood entry?')) return

    setLoading(true)
    try {
      const response = await apiFetch((`/api/v1/moods/${id}`), {
        method: 'DELETE',
        credentials: 'include',
      })
      if (response.ok) {
        setEntries(entries.filter(e => e.id !== id))
      } else {
        setError('Failed to delete mood entry')
      }
    } catch (err) {
      setError('Network error deleting mood entry')
    }
    setLoading(false)
  }

  // Start editing an existing entry
  const handleEdit = (entry: any) => {
    setEditingEntryId(entry.id)
    setEditingMood(entry.mood_level)
    setEditingNote(entry.note || '')
    setEditingDate(entry.entry_date.split('T')[0])
    setActiveTab('checkin')
  }

  // Get mood info
  const getMoodInfo = (level: number) => {
    return MOOD_SCALE.find(m => m.level === level) || MOOD_SCALE[2]
  }

  // Format date for display
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  }

  // Group entries by date for calendar
  const entriesByDate: Record<string, any> = {}
  entries.forEach(e => {
    const key = new Date(e.entry_date).toISOString().split('T')[0]
    if (!entriesByDate[key]) entriesByDate[key] = []
    entriesByDate[key].push(e)
  })

  // Calendar helpers
  const monthYearLabel = calendarDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const firstDayOfMonth = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), 1)
  const lastDayOfMonth = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 0)
  const startingDayOfWeek = firstDayOfMonth.getDay() // 0 = Sunday
  const totalDays = lastDayOfMonth.getDate()

  const previousMonth = () => {
    setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1))
  }

  // Build calendar days array
  const calendarDays: any[] = []
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push({ type: 'empty' })
  }
  for (let d = 1; d <= totalDays; d++) {
    const dateStr = `${calendarDate.getFullYear()}-${(calendarDate.getMonth() + 1).toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`
    const dayEntries = entriesByDate[dateStr]
    calendarDays.push({ type: 'day', day: d, dateStr, entries: dayEntries || [] })
  }

  // Trends calculations
  const weeklyEntries = entries.filter(e => {
    const entryDate = new Date(e.entry_date)
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    return entryDate >= weekAgo
  })

  const monthlyEntries = entries.filter(e => {
    const entryDate = new Date(e.entry_date)
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    return entryDate >= monthAgo
  })

  const calculateAverage = (list: any[]) => {
    if (list.length === 0) return null
    const avg = list.reduce((sum, e) => sum + e.mood_level, 0) / list.length
    return Math.round(avg * 10) / 10
  }

  const getDistribution = (list: any[]) => {
    return MOOD_SCALE.map((mood) => ({
      ...mood,
      count: list.filter(e => e.mood_level === mood.level).length,
    }))
  }

  return (
    <main className="bg-background-soft min-h-screen p-4 md:p-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-bold text-primary-text mb-2">
              Mood Tracker
            </h1>
            <p className="font-serif text-secondary-text">
              Track your daily mood and reflect on your wellbeing journey
            </p>
          </div>
          {user && (
            <div className="text-right md:text-left">
              <p className="font-serif text-lg text-primary-text font-medium">
                Welcome, {user}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="flex gap-2 overflow-x-auto pb-4">
          <button
            onClick={() => { setActiveTab('checkin'); setEditingEntryId(null) }}
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'checkin'
                ? 'bg-secondary-green text-white shadow-sm'
                : 'bg-white text-secondary-text border border-soft-border hover:bg-background-soft'
            }`}
          >
            Daily Check-in
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'history'
                ? 'bg-secondary-green text-white shadow-sm'
                : 'bg-white text-secondary-text border border-soft-border hover:bg-background-soft'
            }`}
          >
            Mood History
          </button>
          <button
            onClick={() => setActiveTab('calendar')}
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'calendar'
                ? 'bg-secondary-green text-white shadow-sm'
                : 'bg-white text-secondary-text border border-soft-border hover:bg-background-soft'
            }`}
          >
            Calendar View
          </button>
          <button
            onClick={() => setActiveTab('trends')}
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'trends'
                ? 'bg-secondary-green text-white shadow-sm'
                : 'bg-white text-secondary-text border border-soft-border hover:bg-background-soft'
            }`}
          >
            Mood Trends
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="max-w-7xl mx-auto">
        {loading && (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm">
            <p className="font-serif text-secondary-text">Loading...</p>
          </div>
        )}

        {error && (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-red-100">
            <p className="font-serif text-red-600 text-center">{error}</p>
          </div>
        )}

        {/* Daily Check-in Tab (Create & Edit) */}
        {activeTab === 'checkin' && (
          <section className="bg-white rounded-xl p-8 shadow-sm mb-8">
            <h2 className="font-serif text-2xl font-bold text-primary-text mb-6">
              {editingEntryId ? 'Edit Mood Entry' : 'Daily Mood Check-in'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              {editingEntryId && (
                <div className="bg-background-soft rounded-lg p-4 mb-6 border border-soft-border">
                  <p className="font-serif text-sm text-secondary-text mb-2">
                    Editing entry from {formatDate(editingDate || '')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEntryId(null)
                      setEditingMood(null)
                      setEditingNote('')
                      setEditingDate(null)
                    }}
                    className="text-primary-green text-sm hover:text-green-900 underline underline-offset-2"
                  >
                    Cancel editing
                  </button>
                </div>
              )}

              <div className="space-y-3">
                <label className="font-serif font-semibold text-primary-text">
                  How are you feeling today?
                </label>
                <div className="flex flex-wrap gap-3">
                  {MOOD_SCALE.map((mood) => {
                    const isSelected = editingEntryId ? editingMood === mood.level : selectedMood === mood.level
                    return (
                      <button
                        key={mood.level}
                        type="button"
                        onClick={() => {
                          if (editingEntryId) setEditingMood(mood.level)
                          else setSelectedMood(mood.level)
                        }}
                        className={`flex flex-col items-center gap-2 rounded-control border px-6 py-4 transition-all ${
                          isSelected
                            ? 'border-2 text-primary-text shadow-md'
                            : 'border-input-border text-secondary-text hover:border-primary-green hover:bg-soft-mint'
                        }`}
                        style={isSelected ? { borderColor: mood.color, backgroundColor: `${mood.color}14` } : undefined}
                        aria-pressed={isSelected}
                      >
                        <mood.Icon className="h-8 w-8" aria-hidden="true" />
                        <span className="font-medium text-sm">{mood.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block font-serif font-semibold text-primary-text">
                  Optional Note
                </label>
                <textarea
                  value={editingEntryId ? editingNote : note}
                  onChange={(e) => {
                    if (editingEntryId) setEditingNote(e.target.value)
                    else setNote(e.target.value)
                  }}
                  rows={3}
                  placeholder={editingEntryId ? 'Edit your note...' : 'How are you feeling right now? Any thoughts?'}
                  className="w-full rounded-lg border border-input-border focus:border-primary-green focus:ring-2 focus:ring-soft-mint p-3 font-serif text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block font-serif font-semibold text-primary-text">
                  Date
                </label>
                <input
                  type="date"
                  value={editingEntryId ? editingDate || '' : entryDate || ''}
                  onChange={(e) => {
                    if (editingEntryId) setEditingDate(e.target.value)
                    else setEntryDate(e.target.value)
                  }}
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full rounded-lg border border-input-border focus:border-primary-green focus:ring-2 focus:ring-soft-mint p-3 font-serif text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={
                  loading ||
                  (editingEntryId ? editingMood === null || !editingDate : selectedMood === null || !entryDate)
                }
                className="w-full bg-secondary-green text-white font-semibold py-3 rounded-xl hover:bg-primary-green transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading
                  ? 'Saving...'
                  : editingEntryId
                    ? 'Update Mood Entry'
                    : selectedMood === null || !entryDate
                      ? 'Select mood and date'
                      : 'Save Mood Entry'}
              </button>
            </form>
          </section>
        )}

        {/* Mood History Tab */}
        {activeTab === 'history' && (
          <section className="bg-white rounded-xl p-8 shadow-sm mb-8">
            <h2 className="font-serif text-2xl font-bold text-primary-text mb-6">
              Mood History
            </h2>

            {entries.length === 0 && (
              <div className="text-center py-12">
                <div className="text-4xl mb-4">ðŸ“Š</div>
                <h3 className="font-serif text-xl text-secondary-text mb-2">
                  No mood entries yet
                </h3>
                <p className="font-serif text-secondary-text mb-6">
                  Start tracking your mood with a daily check-in above.
                </p>
                <button onClick={() => setActiveTab('checkin')} className="bg-secondary-green text-white px-6 py-2 rounded-lg hover:bg-primary-green transition-colors">
                  Record Your Mood
                </button>
              </div>
            )}

            {entries.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-soft-border text-left">
                      <th className="py-3 font-serif font-medium text-secondary-text">Date</th>
                      <th className="py-3 font-serif font-medium text-secondary-text">Mood</th>
                      <th className="py-3 font-serif font-medium text-secondary-text">Note</th>
                      <th className="py-3 font-serif font-medium text-secondary-text text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id} className="border-b border-soft-border hover:bg-background-soft">
                        <td className="py-3 font-serif text-primary-text">
                          {formatDate(entry.entry_date)}
                        </td>
                        <td className="py-3">
                          {(() => {
                            const info = getMoodInfo(entry.mood_level)
                            return (
                              <span className="flex items-center gap-2">
                                <info.Icon className="h-5 w-5" aria-hidden="true" />
                                <span className="font-medium">{info.label}</span>
                              </span>
                            )
                          })()}
                        </td>
                        <td className="py-3 font-serif text-secondary-text">
                          {entry.note || '<em>No note</em>'}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => handleEdit(entry)}
                            className="text-primary-green hover:text-green-900 font-medium text-sm mr-2"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(entry.id)}
                            className="text-red-600 hover:text-red-700 font-medium text-sm"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Calendar View Tab */}
        {activeTab === 'calendar' && (
          <section className="bg-white rounded-xl p-8 shadow-sm mb-8">
            <h2 className="font-serif text-2xl font-bold text-primary-text mb-6">
              Calendar View
            </h2>

            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-serif text-xl font-bold text-primary-text">
                  {monthYearLabel}
                </h3>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={previousMonth}
                  className="px-4 py-2 rounded-lg border border-input-border hover:bg-background-soft text-primary-green hover:bg-soft-mint transition-colors"
                >
                  Previous
                </button>
                <button
                  onClick={nextMonth}
                  className="px-4 py-2 rounded-lg border border-input-border hover:bg-background-soft text-primary-green hover:bg-soft-mint transition-colors"
                >
                  Next
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="font-serif text-xs font-medium text-secondary-text uppercase">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, i) => {
                if (day.type === 'empty') {
                  return <div key={i} className="aspect-square" />
                }

                const moodEntry = day.entries[0]
                const moodInfo = moodEntry ? getMoodInfo(moodEntry.mood_level) : null
                const isToday =
                  day.day === new Date().getDate() &&
                  calendarDate.getMonth() === new Date().getMonth() &&
                  calendarDate.getFullYear() === new Date().getFullYear()

                const cellClass = `aspect-square flex flex-col items-center justify-center rounded-lg border transition-colors ${
                  isToday ? 'border-primary-green bg-background-soft' : 'border-soft-border'
                }`
                const contents = (
                  <>
                    <span className={`text-sm font-medium ${
                      isToday ? 'text-primary-green font-bold' : 'text-primary-text'
                    }`}>{day.day}</span>
                    {moodEntry && moodInfo && (
                      <span className="mt-1" aria-hidden="true">
                        <moodInfo.Icon className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </>
                )

                if (!moodEntry) {
                  return (
                    <div key={i} className={cellClass} aria-current={isToday ? 'date' : undefined}>
                      {contents}
                    </div>
                  )
                }

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleEdit(moodEntry)}
                    aria-label={`${calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} ${day.day}: mood recorded as ${moodInfo!.label}. Edit this entry.`}
                    className={`${cellClass} cursor-pointer hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-800`}
                    style={{ backgroundColor: `${moodInfo!.color}14`, borderColor: moodInfo!.color }}
                  >
                    {contents}
                  </button>
                )
              })}
            </div>

            <div className="mt-4">
              <p className="font-serif text-sm text-secondary-text">
                Click on a date with a mood indicator to edit that entry.
              </p>
            </div>
          </section>
        )}

        {/* Mood Trends Tab */}
        {activeTab === 'trends' && (
          <section className="bg-white rounded-xl p-8 shadow-sm mb-8">
            <h2 className="font-serif text-2xl font-bold text-primary-text mb-6">
              Mood Trends
            </h2>

            {entries.length === 0 && (
              <div className="text-center py-12">
                <div className="text-4xl mb-4">ðŸ“ˆ</div>
                <h3 className="font-serif text-xl text-secondary-text mb-2">
                  No data yet
                </h3>
                <p className="font-serif text-secondary-text mb-6">
                  Record some moods to see your wellness trends.
                </p>
                <button onClick={() => setActiveTab('checkin')} className="bg-secondary-green text-white px-6 py-2 rounded-lg hover:bg-primary-green transition-colors">
                  Record Your Mood
                </button>
              </div>
            )}

            {entries.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Weekly Trends */}
                <div className="space-y-6">
                  <h3 className="font-serif text-xl font-bold text-primary-text">
                    Weekly Summary (last 7 days)
                  </h3>
                  {weeklyEntries.length === 0 ? (
                    <div className="text-center py-6 text-secondary-text">
                      <p className="font-serif">No entries in the past week.</p>
                    </div>
                  ) : (
                    <div>
                      <p className="font-serif text-sm text-secondary-text mb-3">
                        Entries: {weeklyEntries.length}
                      </p>
                      <p className="font-serif text-sm text-secondary-text mb-4">
                        Average mood: <span className="font-medium text-primary-text">{calculateAverage(weeklyEntries)} / 5</span>
                      </p>
                      <div className="space-y-2">
                        {getDistribution(weeklyEntries).map((mood) => (
                          <div key={mood.level} className="flex items-center gap-3">
                            <div className="w-10 text-center font-serif text-sm text-secondary-text">
                              {mood.label}
                            </div>
                            <div className="flex-1 bg-soft-sage rounded-full h-4 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  backgroundColor: mood.color,
                                  width: `${weeklyEntries.length > 0 ? Math.round((mood.count / weeklyEntries.length) * 100) : 0}%`,
                                }}
                              ></div>
                            </div>
                            <div className="w-8 text-right font-serif text-sm text-secondary-text font-mono">
                              {mood.count}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Monthly Trends */}
                <div className="space-y-6">
                  <h3 className="font-serif text-xl font-bold text-primary-text">
                    Monthly Summary (last 30 days)
                  </h3>
                  {monthlyEntries.length === 0 ? (
                    <div className="text-center py-6 text-secondary-text">
                      <p className="font-serif">No entries in the past month.</p>
                    </div>
                  ) : (
                    <div>
                      <p className="font-serif text-sm text-secondary-text mb-3">
                        Entries: {monthlyEntries.length}
                      </p>
                      <p className="font-serif text-sm text-secondary-text mb-4">
                        Average mood: <span className="font-medium text-primary-text">{calculateAverage(monthlyEntries)} / 5</span>
                      </p>
                      <div className="space-y-2">
                        {getDistribution(monthlyEntries).map((mood) => (
                          <div key={mood.level} className="flex items-center gap-3">
                            <div className="w-10 text-center font-serif text-sm text-secondary-text">
                              {mood.label}
                            </div>
                            <div className="flex-1 bg-soft-sage rounded-full h-4 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  backgroundColor: mood.color,
                                  width: `${monthlyEntries.length > 0 ? Math.round((mood.count / monthlyEntries.length) * 100) : 0}%`,
                                }}
                              ></div>
                            </div>
                            <div className="w-8 text-right font-serif text-sm text-secondary-text font-mono">
                              {mood.count}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Overall Stats */}
                <div className="col-span-2">
                  <h3 className="font-serif text-xl font-bold text-primary-text mb-4">
                    Overall Statistics
                  </h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-soft-border">
                      <p className="font-serif text-sm text-secondary-text">Total Entries</p>
                      <p className="font-serif text-2xl font-bold text-primary-green">{entries.length}</p>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-soft-border">
                      <p className="font-serif text-sm text-secondary-text">Average Mood</p>
                      <p className="font-serif text-2xl font-bold text-primary-green">
                        {calculateAverage(entries)} / 5
                      </p>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-soft-border">
                      <p className="font-serif text-sm text-secondary-text">Date Range</p>
                      <p className="font-serif text-sm font-mono text-secondary-text">
                        {formatDate(entries[0].entry_date)} – {formatDate(entries[entries.length - 1].entry_date)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  )
}
