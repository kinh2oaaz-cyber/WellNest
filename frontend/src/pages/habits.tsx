import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, CheckCircle2, Droplets, Flower2, Leaf, Moon } from 'lucide-react'
import { apiFetch, apiUrl } from '../services/api'

// Habit categories matching backend
const HABIT_CATEGORIES = [
  { value: 'Hydration', label: 'Hydration', Icon: Droplets, color: '#4CAF50' },
  { value: 'Sleep', label: 'Sleep', Icon: Moon, color: '#9C27B0' },
  { value: 'Physical Activity', label: 'Physical Activity', Icon: Activity, color: '#2196F3' },
  { value: 'Mindfulness', label: 'Mindfulness', Icon: Flower2, color: '#FF9800' },
  { value: 'Personal', label: 'Personal', Icon: Leaf, color: '#795548' },
]

// Valid frequencies
const HABIT_FREQUENCIES = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
]

export const Habits = () => {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'overview' | 'habits' | 'add-edit' | 'tracking' | 'history'>('overview')
  const [user, setUser] = useState<string | null>(null)
  const [habits, setHabits] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Add/Edit form state
  const [editingHabitId, setEditingHabitId] = useState<number | null>(null)
  const [habitName, setHabitName] = useState('')
  const [habitDescription, setHabitDescription] = useState('')
  const [habitCategory, setHabitCategory] = useState('Personal')
  const [habitTargetValue, setHabitTargetValue] = useState<string | null>(null)
  const [habitTargetUnit, setHabitTargetUnit] = useState('')
  const [habitFrequency, setHabitFrequency] = useState('daily')
  const [habitIsActive, setHabitIsActive] = useState(true)

  // Tracking form state
  const [trackingHabitId, setTrackingHabitId] = useState<number | null>(null)
  const [trackingCompleted, setTrackingCompleted] = useState(false)
  const [trackingValue, setTrackingValue] = useState<string | null>(null)
  const [trackingUnit, setTrackingUnit] = useState('')
  const [trackingNotes, setTrackingNotes] = useState('')
  const [trackingDate, setTrackingDate] = useState<string | null>(null)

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
        loadHabits()
        loadLogs()
      } catch (err) {
        navigate('/signin', { replace: true })
      }
    }
    init()
  }, [navigate])

  // Load habits
  const loadHabits = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiFetch(('/api/v1/habits/'), { credentials: 'include' })
      if (response.ok) {
        const data = await response.json()
        setHabits(data.habits || [])
      } else {
        setError('Failed to load habits')
      }
    } catch (err) {
      setError('Network error loading habits')
    }
    setLoading(false)
  }

  // Load logs
  const loadLogs = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiFetch(('/api/v1/habits/logs'), { credentials: 'include' })
      if (response.ok) {
        const data = await response.json()
        setLogs(data.logs || [])
      } else {
        setError('Failed to load habit logs')
      }
    } catch (err) {
      setError('Network error loading habit logs')
    }
    setLoading(false)
  }

  // Create or update habit
  const handleHabitSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const isEditing = editingHabitId !== null

    setLoading(true)
    setError(null)
    try {
      const response = await fetch(
        apiUrl(isEditing ? `/api/v1/habits/${editingHabitId}` : '/api/v1/habits/'),
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            name: habitName,
            description: habitDescription || undefined,
            category: habitCategory,
            target_value: habitTargetValue ? parseInt(habitTargetValue, 10) : undefined,
            target_unit: habitTargetUnit || undefined,
            frequency: habitFrequency,
            is_active: habitIsActive,
          }),
        }
      )

      if (response.ok) {
        await loadHabits()
        setEditingHabitId(null)
        setHabitName('')
        setHabitDescription('')
        setHabitCategory('Personal')
        setHabitTargetValue(null)
        setHabitTargetUnit('')
        setHabitFrequency('daily')
        setHabitIsActive(true)
        setActiveTab('habits')
        setError(null)
      } else {
        const errData = await response.json()
        setError(errData.detail || `Failed to ${isEditing ? 'update' : 'create'} habit`)
      }
    } catch (err) {
      setError(`Network error ${isEditing ? 'updating' : 'creating'} habit`)
    }
    setLoading(false)
  }

  // Delete habit
  const handleDeleteHabit = async (id: number) => {
    if (!confirm('Delete this habit? All associated progress logs will also be deleted.')) return

    setLoading(true)
    try {
      const response = await apiFetch((`/api/v1/habits/${id}`), {
        method: 'DELETE',
        credentials: 'include',
      })
      if (response.ok) {
        setHabits(habits.filter(h => h.id !== id))
      } else {
        setError('Failed to delete habit')
      }
    } catch (err) {
      setError('Network error deleting habit')
    }
    setLoading(false)
  }

  // Start editing a habit
  const handleEditHabit = (habit: any) => {
    setEditingHabitId(habit.id)
    setHabitName(habit.name)
    setHabitDescription(habit.description || '')
    setHabitCategory(habit.category)
    setHabitTargetValue(habit.target_value ? String(habit.target_value) : null)
    setHabitTargetUnit(habit.target_unit || '')
    setHabitFrequency(habit.frequency)
    setHabitIsActive(habit.is_active)
    setActiveTab('add-edit')
  }

  // Get category info
  const getCategoryInfo = (category: string) => {
    return HABIT_CATEGORIES.find(c => c.value === category) || HABIT_CATEGORIES[4]
  }

  // Format date for display
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  }

  // Get today's date string
  const todayStr = new Date().toISOString().split('T')[0]

  // Get today's logs
  const todayLogs = logs.filter(l => l.logged_date.split('T')[0] === todayStr)

  // Get completion status for each active habit today
  const activeHabits = habits.filter(h => h.is_active)
  const todayCompletionMap: Record<number, any> = {}
  todayLogs.forEach(log => {
    todayCompletionMap[log.habit_id] = log
  })

  // Progress windows (date-based, inclusive)
  const toDateOnly = (d: Date) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const todayDate = toDateOnly(new Date())
  const weekStart = new Date(todayDate)
  weekStart.setUTCDate(weekStart.getUTCDate() - 6) // last 7 calendar days including today
  const monthStart = new Date(todayDate)
  monthStart.setUTCDate(monthStart.getUTCDate() - 29) // last 30 calendar days including today

  const inRange = (dateStr: string, start: Date, end: Date) => {
    const d = toDateOnly(new Date(dateStr))
    return d >= start && d <= end
  }

  // Frequency-aware "due now" summary:
  // - daily: due today if not completed today
  // - weekly: due this week if not completed in current calendar week (Mon-Sun, UTC-based)
  const startOfWeekUTC = (d: Date) => {
    const date = toDateOnly(d)
    const day = date.getUTCDay() // 0 Sun .. 6 Sat
    const diff = (day === 0 ? -6 : 1) - day // move to Monday
    date.setUTCDate(date.getUTCDate() + diff)
    return date
  }
  const weekStartCurrent = startOfWeekUTC(new Date())
  const weekEndCurrent = new Date(weekStartCurrent)
  weekEndCurrent.setUTCDate(weekEndCurrent.getUTCDate() + 6)

  const isHabitCompletedForCurrentPeriod = (habit: any) => {
    if (habit.frequency === 'weekly') {
      return logs.some(l => l.habit_id === habit.id && l.completed && inRange(l.logged_date, weekStartCurrent, weekEndCurrent))
    }
    // daily (default)
    return todayLogs.some(l => l.habit_id === habit.id && l.completed)
  }

  const dueHabits = activeHabits // all active habits have a current period opportunity
  const todayCompletedCount = dueHabits.filter(h => isHabitCompletedForCurrentPeriod(h)).length
  const todayTotalCount = dueHabits.length

  // Frequency-aware expected opportunities.
  // Rules (documented):
  // - daily: 1 opportunity per calendar day in the period.
  // - weekly: 1 opportunity per 7-day block in the period (ceil(days/7)).
  //   A week is counted as satisfied if there is any completed log in that week window.
  // - No scheduled opportunities => percentage is null (shown as N/A), not 0/100%.
  const expectedForPeriod = (frequency: string, days: number) => {
    if (frequency === 'daily') return days
    if (frequency === 'weekly') return Math.max(1, Math.ceil(days / 7))
    return 0
  }

  const countCompletedInPeriod = (habit: any, start: Date, end: Date) => {
    const habitLogs = logs.filter(l => l.habit_id === habit.id && inRange(l.logged_date, start, end))
    if (habit.frequency === 'weekly') {
      // Count completed weeks (distinct 7-day buckets from start)
      const completedWeeks = new Set<number>()
      habitLogs.forEach(l => {
        if (!l.completed) return
        const d = toDateOnly(new Date(l.logged_date))
        const diffDays = Math.floor((d.getTime() - start.getTime()) / (24 * 60 * 60 * 1000))
        const bucket = Math.floor(diffDays / 7)
        completedWeeks.add(bucket)
      })
      return completedWeeks.size
    }
    // daily: count completed days (unique dates)
    const completedDays = new Set(
      habitLogs.filter(l => l.completed).map(l => toDateOnly(new Date(l.logged_date)).toISOString().slice(0, 10))
    )
    return completedDays.size
  }

  // Habit-specific stats
  const habitStats = activeHabits.map(habit => {
    const weeklyExpected = expectedForPeriod(habit.frequency, 7)
    const monthlyExpected = expectedForPeriod(habit.frequency, 30)
    const weeklyCompleted = countCompletedInPeriod(habit, weekStart, todayDate)
    const monthlyCompleted = countCompletedInPeriod(habit, monthStart, todayDate)

    return {
      ...habit,
      weeklyCompleted,
      weeklyExpected,
      monthlyCompleted,
      monthlyExpected,
      weeklyPercentage: weeklyExpected > 0 ? Math.round((weeklyCompleted / weeklyExpected) * 100) : null,
      monthlyPercentage: monthlyExpected > 0 ? Math.round((monthlyCompleted / monthlyExpected) * 100) : null,
    }
  })

  // Create or update habit log
  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (trackingHabitId === null) {
      setError('Please select a habit')
      return
    }
    if (!trackingDate) {
      setError('Please select a date')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const response = await apiFetch((`/api/v1/habits/${trackingHabitId}/logs`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          logged_date: trackingDate,
          completed: trackingCompleted,
          value: trackingValue ? parseInt(trackingValue, 10) : undefined,
          unit: trackingUnit || undefined,
          notes: trackingNotes || undefined,
        }),
      })

      if (response.ok) {
        await loadLogs()
        await loadHabits()
        setTrackingHabitId(null)
        setTrackingCompleted(false)
        setTrackingValue(null)
        setTrackingUnit('')
        setTrackingNotes('')
        setTrackingDate(null)
        setError(null)
      } else {
        const errData = await response.json()
        setError(errData.detail || 'Failed to save habit log')
      }
    } catch (err) {
      setError('Network error saving habit log')
    }
    setLoading(false)
  }

  // Start tracking a specific habit
  const startTracking = (habitId: number) => {
    const habit = habits.find(h => h.id === habitId)
    if (!habit) return

    setTrackingHabitId(habitId)
    setTrackingCompleted(false)
    setTrackingValue(null)
    setTrackingUnit(habit.target_unit || '')
    setTrackingNotes('')
    setTrackingDate(todayStr)

    // Check if there's already a log for today
    const existingLog = todayLogs.find(l => l.habit_id === habitId)
    if (existingLog) {
      setTrackingCompleted(existingLog.completed)
      setTrackingValue(existingLog.value ? String(existingLog.value) : null)
      setTrackingUnit(existingLog.unit || '')
      setTrackingNotes(existingLog.notes || '')
    }

    setActiveTab('tracking')
  }

  return (
    <main className="bg-background-soft min-h-screen p-4 md:p-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-bold text-primary-text mb-2">
              Healthy Habits
            </h1>
            <p className="font-serif text-secondary-text">
              Build and track your personal wellness routines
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
            onClick={() => { setActiveTab('overview'); setEditingHabitId(null); setTrackingHabitId(null) }}
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'overview'
                ? 'bg-secondary-green text-white shadow-sm'
                : 'bg-white text-secondary-text border border-soft-border hover:bg-background-soft'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('habits')}
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'habits'
                ? 'bg-secondary-green text-white shadow-sm'
                : 'bg-white text-secondary-text border border-soft-border hover:bg-background-soft'
            }`}
          >
            My Habits
          </button>
          <button
            onClick={() => setActiveTab('tracking')}
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'tracking'
                ? 'bg-secondary-green text-white shadow-sm'
                : 'bg-white text-secondary-text border border-soft-border hover:bg-background-soft'
            }`}
          >
            Daily Tracking
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'history'
                ? 'bg-secondary-green text-white shadow-sm'
                : 'bg-white text-secondary-text border border-soft-border hover:bg-background-soft'
            }`}
          >
            History & Progress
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

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <section className="bg-white rounded-xl p-8 shadow-sm mb-8">
            <h2 className="font-serif text-2xl font-bold text-primary-text mb-6">
              Habit Overview
            </h2>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-lg p-6 shadow-sm border border-soft-border">
                <p className="font-serif text-sm text-secondary-text">Active Habits</p>
                <p className="font-serif text-2xl font-bold text-primary-green">{activeHabits.length}</p>
              </div>
              <div className="bg-white rounded-lg p-6 shadow-sm border border-soft-border">
                <p className="font-serif text-sm text-secondary-text">Completed (Current Period)</p>
                <p className="font-serif text-2xl font-bold text-primary-green">{todayCompletedCount}</p>
              </div>
              <div className="bg-white rounded-lg p-6 shadow-sm border border-soft-border">
                <p className="font-serif text-sm text-secondary-text">Remaining (Current Period)</p>
                <p className="font-serif text-2xl font-bold text-secondary-green">{Math.max(0, todayTotalCount - todayCompletedCount)}</p>
              </div>
            </div>

            {/* Today's Progress */}
            <div className="mb-8">
              <h3 className="font-serif text-xl font-bold text-primary-text mb-4">
                Today's Habits
              </h3>
              {activeHabits.length === 0 ? (
                <div className="text-center py-8 text-secondary-text">
                  <p className="font-serif">No active habits yet.</p>
                  <p className="font-serif text-sm mt-2">Create your first habit in the My Habits tab.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeHabits.map(habit => {
                    const todayLog = todayCompletionMap[habit.id]
                    const categoryInfo = getCategoryInfo(habit.category)
                    const isCompleted = isHabitCompletedForCurrentPeriod(habit)
                    const hasValue = todayLog?.value !== null && todayLog?.value !== undefined

                    return (
                      <div key={habit.id} className="flex items-center justify-between p-4 rounded-lg border border-soft-border hover:border-soft-border transition-colors cursor-pointer" onClick={() => startTracking(habit.id)}>
                        <div className="flex items-center gap-4">
                          <span className="text-2xl"><categoryInfo.Icon className="h-6 w-6" aria-hidden="true" /></span>
                          <div>
                            <p className="font-serif font-medium text-primary-text">{habit.name}</p>
                            <p className="font-serif text-xs text-secondary-text">{habit.frequency === 'weekly' ? 'Weekly goal' : 'Daily goal'}</p>
                            <p className="font-serif text-sm text-secondary-text">
                              {habit.target_value && habit.target_unit
                                ? `Target: ${habit.target_value} ${habit.target_unit}`
                                : `Category: ${habit.category}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {isCompleted ? (
                            <span className="flex items-center gap-2 text-primary-green font-medium">
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Completed
                            </span>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                startTracking(habit.id)
                              }}
                              className="px-4 py-2 rounded-lg border border-primary-green text-primary-green font-medium text-sm hover:bg-secondary-green hover:text-white transition-colors"
                            >
                              {habit.frequency === 'weekly' ? 'Log this week' : 'Mark Complete'}
                            </button>
                          )}
                          {hasValue && todayLog?.value !== null && todayLog?.unit && (
                            <span className="text-sm font-medium text-secondary-text">
                              {todayLog.value} {todayLog.unit}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Progress Summary */}
            <div>
              <h3 className="font-serif text-xl font-bold text-primary-text mb-4">
                Progress Summary
              </h3>
              {habitStats.length === 0 ? (
                <div className="text-center py-8 text-secondary-text">
                  <p className="font-serif">No habit data yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {habitStats.map(stat => (
                    <div key={stat.id} className="bg-white rounded-lg p-6 shadow-sm border border-soft-border">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-serif font-medium text-primary-text">{stat.name}</p>
                          <p className="font-serif text-xs text-secondary-text">
                            {getCategoryInfo(stat.category).label} Â· {stat.frequency === 'weekly' ? 'Weekly habit' : 'Daily habit'}
                          </p>
                        </div>
                        <span className="text-2xl font-bold text-primary-green">
                          {stat.weeklyPercentage === null ? 'N/A' : `${stat.weeklyPercentage}%`}
                        </span>
                      </div>
                      <p className="font-serif text-sm text-secondary-text mb-2">
                        Last 7 days: {stat.weeklyCompleted}/{stat.weeklyExpected} {stat.frequency === 'weekly' ? 'week(s)' : 'day(s)'}
                      </p>
                      <p className="font-serif text-xs text-secondary-text mb-4">
                        Last 30 days: {stat.monthlyCompleted}/{stat.monthlyExpected} {stat.frequency === 'weekly' ? 'week(s)' : 'day(s)'}
                        {stat.monthlyPercentage === null ? '' : ` (${stat.monthlyPercentage}%)`}
                      </p>
                      <div className="w-full bg-soft-sage rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full bg-secondary-green rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(stat.weeklyPercentage ?? 0, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* My Habits Tab */}
        {activeTab === 'habits' && (
          <section className="bg-white rounded-xl p-8 shadow-sm mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl font-bold text-primary-text">
                My Habits
              </h2>
            </div>

            {habits.length === 0 && (
              <div className="text-center py-12">
                <div className="text-4xl mb-4">ðŸ“‹</div>
                <h3 className="font-serif text-xl text-secondary-text mb-2">
                  No habits yet
                </h3>
                <p className="font-serif text-secondary-text mb-6">
                  Start building your wellness routine by creating your first habit.
                </p>
                <button onClick={() => setActiveTab('add-edit')} className="bg-secondary-green text-white px-6 py-3 rounded-lg hover:bg-primary-green transition-colors font-medium">
                  Create Your First Habit
                </button>
              </div>
            )}

            {habits.length > 0 && (
              <div className="space-y-3">
                {habits.map(habit => {
                  const categoryInfo = getCategoryInfo(habit.category)
                  const todayLog = todayCompletionMap[habit.id]
                  const isCompletedToday = todayLog?.completed || false

                  return (
                    <div key={habit.id} className="bg-white rounded-xl p-6 shadow-sm border border-soft-border flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${categoryInfo.color}20`}>
                          <span className="text-xl"><categoryInfo.Icon className="h-6 w-6" aria-hidden="true" /></span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-serif font-medium text-primary-text truncate">{habit.name}</p>
                          {habit.description && (
                            <p className="font-serif text-sm text-secondary-text truncate">{habit.description}</p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <span className={`text-xs font-medium px-2 py-1 rounded-full ${categoryInfo.color}10 text-${categoryInfo.color.replace('#', '')}`}>
                              {habit.category}
                            </span>
                            {habit.target_value && habit.target_unit && (
                              <span className="text-xs font-medium text-secondary-text bg-soft-mint px-2 py-1 rounded-full">
                                {habit.target_value} {habit.target_unit}
                              </span>
                            )}
                            {habit.frequency === 'daily' && (
                              <span className="text-xs font-medium text-secondary-text bg-soft-mint px-2 py-1 rounded-full">
                                Daily
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {isCompletedToday ? (
                          <span className="flex items-center gap-2 text-primary-green font-medium text-sm">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Completed Today
                          </span>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              startTracking(habit.id)
                            }}
                            className="px-4 py-2 rounded-lg border border-primary-green text-primary-green font-medium text-sm hover:bg-secondary-green hover:text-white transition-colors"
                          >
                            Track
                          </button>
                        )}
                        <button
                          onClick={() => handleEditHabit(habit)}
                          className="px-4 py-2 rounded-lg border border-input-border text-secondary-text font-medium text-sm hover:bg-background-soft hover:text-primary-green hover:border-primary-green transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteHabit(habit.id)}
                          className="px-4 py-2 rounded-lg border border-transparent text-red-600 font-medium text-sm hover:bg-red-50 hover:text-red-700 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* Add/Edit Habit Tab */}
        {activeTab === 'add-edit' && (
          <section className="bg-white rounded-xl p-8 shadow-sm mb-8 max-w-2xl mx-auto">
            <h2 className="font-serif text-2xl font-bold text-primary-text mb-6">
              {editingHabitId ? 'Edit Habit' : 'Create New Habit'}
            </h2>

            <form onSubmit={handleHabitSubmit} className="space-y-6">
              {editingHabitId && (
                <div className="bg-background-soft rounded-lg p-4 mb-6 border border-soft-border">
                  <p className="font-serif text-sm text-secondary-text mb-2">
                    Editing existing habit. Changes will apply to all future tracking.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingHabitId(null)
                      setHabitName('')
                      setHabitDescription('')
                      setHabitCategory('Personal')
                      setHabitTargetValue(null)
                      setHabitTargetUnit('')
                      setHabitFrequency('daily')
                      setHabitIsActive(true)
                    }}
                    className="text-primary-green text-sm hover:text-green-900 underline underline-offset-2"
                  >
                    Cancel editing
                  </button>
                </div>
              )}

              <div className="space-y-3">
                <label className="block font-serif font-semibold text-primary-text">
                  Habit Name
                </label>
                <input
                  type="text"
                  value={habitName}
                  onChange={(e) => setHabitName(e.target.value)}
                  placeholder="e.g., Drink water, Morning walk, Meditation"
                  className="w-full rounded-lg border border-input-border focus:border-primary-green focus:ring-2 focus:ring-soft-mint p-3 font-serif text-sm"
                  required
                />
              </div>

              <div className="space-y-3">
                <label className="block font-serif font-semibold text-primary-text">
                  Description (Optional)
                </label>
                <textarea
                  value={habitDescription}
                  onChange={(e) => setHabitDescription(e.target.value)}
                  rows={2}
                  placeholder="What is this habit about?"
                  className="w-full rounded-lg border border-input-border focus:border-primary-green focus:ring-2 focus:ring-soft-mint p-3 font-serif text-sm"
                />
              </div>

              <div className="space-y-3">
                <label className="block font-serif font-semibold text-primary-text">
                  Category
                </label>
                <div className="flex gap-3">
                  {HABIT_CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setHabitCategory(cat.value)}
                      className={`px-4 py-2 rounded-lg border transition-colors text-sm font-medium ${
                        habitCategory === cat.value
                          ? `border-${cat.color.replace('#', '')} bg-${cat.color.replace('#', '')}10 text-${cat.color.replace('#', '')}`
                          : 'border-soft-border text-secondary-text hover:border-soft-border'
                      }`}
                    >
                      <cat.Icon className="h-4 w-4" aria-hidden="true" /> {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className="block font-serif font-semibold text-primary-text">
                    Target Value (Optional)
                  </label>
                  <input
                    type="number"
                    value={habitTargetValue || ''}
                    onChange={(e) => setHabitTargetValue(e.target.value)}
                    placeholder="e.g., 8, 30, 10"
                    min="0"
                    className="w-full rounded-lg border border-input-border focus:border-primary-green focus:ring-2 focus:ring-soft-mint p-3 font-serif text-sm"
                  />
                  <p className="font-serif text-xs text-secondary-text">
                    Your personal target (not a medical recommendation)
                  </p>
                </div>

                <div className="space-y-3">
                  <label className="block font-serif font-semibold text-primary-text">
                    Target Unit (Optional)
                  </label>
                  <input
                    type="text"
                    value={habitTargetUnit}
                    onChange={(e) => setHabitTargetUnit(e.target.value)}
                    placeholder="e.g., glasses, minutes, sessions"
                    className="w-full rounded-lg border border-input-border focus:border-primary-green focus:ring-2 focus:ring-soft-mint p-3 font-serif text-sm"
                  />
                  <p className="font-serif text-xs text-secondary-text">
                    Unit of measurement for your target
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <label className="block font-serif font-semibold text-primary-text">
                  Frequency
                </label>
                <div className="flex gap-3">
                  {HABIT_FREQUENCIES.map((freq) => (
                    <button
                      key={freq.value}
                      type="button"
                      onClick={() => setHabitFrequency(freq.value)}
                      className={`px-4 py-2 rounded-lg border transition-colors text-sm font-medium ${
                        habitFrequency === freq.value
                          ? 'border-primary-green bg-soft-mint text-primary-green'
                          : 'border-soft-border text-secondary-text hover:border-soft-border'
                      }`}
                    >
                      {freq.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={habitIsActive}
                    onChange={(e) => setHabitIsActive(e.target.checked)}
                    className="rounded border-input-border accent-green-800 focus:ring-primary-green"
                  />
                  <span className="font-serif text-sm text-primary-text">Active habit</span>
                </label>
                <p className="font-serif text-xs text-secondary-text">
                  Inactive habits won't appear in daily tracking
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-secondary-green text-white font-semibold py-3 rounded-xl hover:bg-primary-green transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Saving...' : editingHabitId ? 'Update Habit' : 'Create Habit'}
              </button>
            </form>
          </section>
        )}

        {/* Daily Tracking Tab */}
        {activeTab === 'tracking' && (
          <section className="bg-white rounded-xl p-8 shadow-sm mb-8 max-w-lg mx-auto">
            <h2 className="font-serif text-2xl font-bold text-primary-text mb-6">
              Daily Tracking
            </h2>

            <form onSubmit={handleLogSubmit} className="space-y-6">
              <div className="space-y-3">
                <label className="block font-serif font-semibold text-primary-text">
                  Select Habit
                </label>
                <div>
                  {activeHabits.map(habit => {
                    const categoryInfo = getCategoryInfo(habit.category)
                    const isSelected = trackingHabitId === habit.id
                    const todayLog = todayCompletionMap[habit.id]
                    return (
                      <button
                        key={habit.id}
                        type="button"
                        onClick={() => startTracking(habit.id)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-colors ${
                          isSelected
                            ? `border-${categoryInfo.color.replace('#', '')} bg-${categoryInfo.color.replace('#', '')}10`
                            : 'border-soft-border hover:border-soft-border hover:bg-background-soft'
                        }`}
                      >
                        <span className="text-xl"><categoryInfo.Icon className="h-6 w-6" aria-hidden="true" /></span>
                        <div className="flex-1 min-w-0">
                          <p className="font-serif font-medium text-primary-text truncate">{habit.name}</p>
                          <p className="font-serif text-xs text-secondary-text">
                            {habit.target_value && habit.target_unit
                              ? `Target: ${habit.target_value} ${habit.target_unit}`
                              : `Category: ${habit.category}`}
                          </p>
                        </div>
                        {todayLog && (
                          <span className={`text-xs font-medium ${todayLog.completed ? 'text-primary-green' : 'text-secondary-text'}`}>
                            {todayLog.completed ? 'Completed' : 'Pending'}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {trackingHabitId && (
                <div className="bg-background-soft rounded-lg p-6 border border-soft-border space-y-5">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-primary-text mb-3">
                      Track: {habits.find(h => h.id === trackingHabitId)?.name}
                    </h3>
                    <p className="font-serif text-sm text-secondary-text mb-3">
                      Date: {formatDate(trackingDate || todayStr)}
                    </p>

                    <div className="space-y-3">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={trackingCompleted}
                          onChange={(e) => setTrackingCompleted(e.target.checked)}
                          className="rounded border-input-border accent-green-800 focus:ring-primary-green"
                        />
                        <span className="font-serif text-sm text-primary-text">Mark as completed</span>
                      </label>

                      <div className="space-y-2">
                        <label className="block font-serif font-semibold text-primary-text">
                          Value (Optional)
                        </label>
                        <input
                          type="number"
                          value={trackingValue || ''}
                          onChange={(e) => setTrackingValue(e.target.value)}
                          min="0"
                          placeholder="e.g., 8, 30"
                          className="w-full rounded-lg border border-input-border focus:border-primary-green focus:ring-2 focus:ring-soft-mint p-3 font-serif text-sm"
                        />
                        <p className="font-serif text-xs text-secondary-text">
                          Numeric value for your target (e.g., glasses of water, minutes of activity)
                        </p>
                      </div>

                      <div className="space-y-2">
                        <label className="block font-serif font-semibold text-primary-text">
                          Unit (Optional)
                        </label>
                        <input
                          type="text"
                          value={trackingUnit}
                          onChange={(e) => setTrackingUnit(e.target.value)}
                          placeholder="e.g., glasses, minutes"
                          className="w-full rounded-lg border border-input-border focus:border-primary-green focus:ring-2 focus:ring-soft-mint p-3 font-serif text-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block font-serif font-semibold text-primary-text">
                          Notes (Optional)
                        </label>
                        <textarea
                          value={trackingNotes}
                          onChange={(e) => setTrackingNotes(e.target.value)}
                          rows={2}
                          placeholder="How did it go?"
                          className="w-full rounded-lg border border-input-border focus:border-primary-green focus:ring-2 focus:ring-soft-mint p-3 font-serif text-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block font-serif font-semibold text-primary-text">
                          Date
                        </label>
                        <input
                          type="date"
                          value={trackingDate || ''}
                          onChange={(e) => setTrackingDate(e.target.value)}
                          max={todayStr}
                          className="w-full rounded-lg border border-input-border focus:border-primary-green focus:ring-2 focus:ring-soft-mint p-3 font-serif text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-secondary-green text-white font-semibold py-3 rounded-xl hover:bg-primary-green transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Saving...' : 'Save Progress'}
                  </button>
                </div>
              )}
            </form>
          </section>
        )}

        {/* History & Progress Tab */}
        {activeTab === 'history' && (
          <section className="bg-white rounded-xl p-8 shadow-sm mb-8">
            <h2 className="font-serif text-2xl font-bold text-primary-text mb-6">
              History & Progress
            </h2>

            {habits.length === 0 && (
              <div className="text-center py-12">
                <div className="text-4xl mb-4">ðŸ“Š</div>
                <h3 className="font-serif text-xl text-secondary-text mb-2">
                  No habit data yet
                </h3>
                <p className="font-serif text-secondary-text mb-6">
                  Create some habits and track your progress to see your history.
                </p>
              </div>
            )}

            {habits.length > 0 && (
              <div className="space-y-8">
                {/* Weekly Summary */}
                <div>
                  <h3 className="font-serif text-xl font-bold text-primary-text mb-4">
                    Weekly Summary (Last 7 Days)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {habitStats.slice(0, 3).map(stat => (
                      <div key={stat.id} className="bg-white p-5 rounded-lg shadow-sm border border-soft-border">
                        <p className="font-serif text-sm text-secondary-text">{stat.name}</p>
                        <p className="font-serif text-2xl font-bold text-primary-green">
                          {stat.weeklyCompleted}/{stat.weeklyTotal}
                        </p>
                        <p className="font-serif text-sm text-secondary-text">
                          {stat.weeklyPercentage}% completion
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Monthly Summary */}
                <div>
                  <h3 className="font-serif text-xl font-bold text-primary-text mb-4">
                    Monthly Summary (Last 30 Days)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {habitStats.map(stat => (
                      <div key={stat.id} className="bg-white p-5 rounded-lg shadow-sm border border-soft-border">
                        <p className="font-serif text-sm text-secondary-text">{stat.name}</p>
                        <p className="font-serif text-2xl font-bold text-primary-green">
                          {stat.monthlyCompleted}/{stat.monthlyTotal}
                        </p>
                        <p className="font-serif text-sm text-secondary-text">
                          {stat.monthlyPercentage}% completion
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Habit History Table */}
                <div>
                  <h3 className="font-serif text-xl font-bold text-primary-text mb-4">
                    Recent Activity
                  </h3>
                  {logs.length === 0 ? (
                    <div className="text-center py-8 text-secondary-text">
                      <p className="font-serif">No activity logged yet.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b border-soft-border text-left">
                            <th className="py-3 font-serif font-medium text-secondary-text">Date</th>
                            <th className="py-3 font-serif font-medium text-secondary-text">Habit</th>
                            <th className="py-3 font-serif font-medium text-secondary-text">Status</th>
                            <th className="py-3 font-serif font-medium text-secondary-text text-right">Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {logs.slice(0, 20).map(log => {
                            const habit = habits.find(h => h.id === log.habit_id)
                            return (
                              <tr key={log.id} className="border-b border-soft-border hover:bg-background-soft">
                                <td className="py-3 font-serif text-primary-text">
                                  {formatDate(log.logged_date)}
                                </td>
                                <td className="py-3 font-serif text-secondary-text">
                                  {habit?.name || 'Unknown Habit'}
                                </td>
                                <td className="py-3">
                                  {log.completed ? (
                                    <span className="text-primary-green font-medium text-sm"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Completed</span>
                                  ) : (
                                    <span className="text-secondary-text font-medium text-sm">Not Completed</span>
                                  )}
                                </td>
                                <td className="py-3 font-serif text-secondary-text text-right">
                                  {log.value !== null && log.value !== undefined && log.unit ? (
                                    `${log.value} ${log.unit}`
                                  ) : (
                                    <span className="text-secondary-text">—</span>
                                  )}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  )
}
