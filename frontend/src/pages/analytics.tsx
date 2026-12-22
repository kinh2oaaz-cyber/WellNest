import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../services/api'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Heart,
  Loader2,
  RotateCcw,
  Smile,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

type RangeKey = '7d' | '30d' | '90d' | 'all'

type TrendPoint = {
  bucket_start: string
  label: string
  entries: number
  average_mood: number | null
}

type MoodDistribution = { level: number; label: string; count: number }

type HabitAnalytics = {
  id: number
  name: string
  category: string
  frequency: string
  is_active: boolean
  completed: number
  expected: number
  completion_rate_percent: number | null
}

type Summary = {
  insights: { kind: string; text: string }[]
  insights_note: string
  range: {
    key: RangeKey
    start_date: string | null
    end_date: string
    days: number | null
    trend_granularity: 'daily' | 'weekly'
    timezone_note: string
  }
  overview: {
    mood_entries: number
    days_with_mood: number
    active_habits: number
    habit_completion_rate_percent: number | null
  }
  moods: {
    total_entries: number
    days_with_entries: number
    average_mood: number | null
    distribution: MoodDistribution[]
    trend: TrendPoint[]
  }
  habits: {
    active_habits: number
    completed: number
    expected: number
    completion_rate_percent: number | null
    habits: HabitAnalytics[]
    activity: { bucket_start: string; label: string; completed: number }[]
    by_weekday: { weekday: number; label: string; completed: number }[]
    most_active_weekday: string | null
  }
}

type ActivityItem = {
  kind: 'mood' | 'habit'
  id: number
  date: string
  label: string
  detail: string
}

type ActivityPage = {
  items: ActivityItem[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

const RANGES: { key: RangeKey; label: string }[] = [
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: '90d', label: 'Last 90 days' },
  { key: 'all', label: 'All time' },
]

const MOOD_COLORS: Record<number, string> = {
  1: '#F44336',
  2: '#FF9800',
  3: '#FFC107',
  4: '#4CAF50',
  5: '#8BC34A',
}

const pctLabel = (value: number | null) => (value === null ? 'N/A' : `${value}%`)

const formatDate = (value: string) => {
  const d = new Date(value + 'T00:00:00')
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export const Analytics = () => {
  const navigate = useNavigate()
  const [range, setRange] = useState<RangeKey>('30d')
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)

  const [activity, setActivity] = useState<ActivityPage | null>(null)
  const [activityPage, setActivityPage] = useState(1)
  const [activityLoading, setActivityLoading] = useState(true)
  const [activityError, setActivityError] = useState<string | null>(null)

  const apiGet = useCallback(
    async <T,>(path: string): Promise<T> => {
      const res = await apiFetch((path), { credentials: 'include' })
      if (res.status === 401) {
        navigate('/signin', { replace: true })
        throw new Error('Please sign in again.')
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.detail || `Request failed (${res.status})`)
      }
      return (await res.json()) as T
    },
    [navigate]
  )

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    apiGet<Summary>(`/api/v1/analytics/summary?range=${range}`)
      .then((data) => {
        if (!cancelled) setSummary(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load analytics.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [range, retryKey, apiGet])

  useEffect(() => {
    setActivityPage(1)
  }, [range])

  useEffect(() => {
    let cancelled = false
    setActivityLoading(true)
    setActivityError(null)
    apiGet<ActivityPage>(`/api/v1/analytics/activity?range=${range}&page=${activityPage}&page_size=10`)
      .then((data) => {
        if (!cancelled) setActivity(data)
      })
      .catch((err) => {
        if (!cancelled) setActivityError(err instanceof Error ? err.message : 'Could not load activity history.')
      })
      .finally(() => {
        if (!cancelled) setActivityLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [range, activityPage, apiGet])

  const moodChartData = useMemo(
    () =>
      (summary?.moods.trend || []).map((p) => ({
        label: p.label,
        average: p.average_mood,
        entries: p.entries,
      })),
    [summary]
  )

  const distributionData = useMemo(
    () =>
      (summary?.moods.distribution || []).map((d) => ({
        label: d.label,
        level: d.level,
        count: d.count,
      })),
    [summary]
  )

  return (
    <main className="bg-background-soft min-h-screen">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12">
        {/* Header */}
        <header className="mb-8">
          <p className="text-primary-green font-medium mb-2 flex items-center gap-2">
            <BarChart3 className="w-4 h-4" aria-hidden="true" /> Progress Analytics
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-primary-text mb-2">
            Your wellness patterns
          </h1>
          <p className="text-secondary-text max-w-2xl">
            A summary of your own mood check-ins and habit tracking. These are activity counts for
            self-reflection - they are not a clinical assessment.
          </p>
        </header>

        {/* Range filter */}
        <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              aria-pressed={range === r.key}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2 ${
                range === r.key
                  ? 'bg-primary-green text-white border-primary-green'
                  : 'bg-white text-primary-text border-soft-border hover:border-soft-sage hover:bg-soft-sage/10'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Error */}
        {!loading && error && (
          <div role="alert" className="bg-white rounded-2xl p-8 shadow-sm border border-red-100 text-center mb-8">
            <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" aria-hidden="true" />
            <h2 className="font-serif text-xl font-bold text-primary-text mb-2">Analytics could not be loaded</h2>
            <p className="text-secondary-text mb-5">{error}</p>
            <button
              onClick={() => setRetryKey((k) => k + 1)}
              className="inline-flex items-center gap-2 bg-primary-green text-white px-5 py-2.5 rounded-xl font-medium hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Try again
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && !error && (
          <div aria-busy="true" aria-live="polite" className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-soft-border animate-pulse">
                <div className="h-4 bg-soft-mint rounded w-1/3 mb-4" />
                <div className="h-8 bg-soft-mint rounded w-1/2" />
              </div>
            ))}
            <span className="sr-only">Loading analytics…</span>
          </div>
        )}

        {!loading && !error && summary && (
          <>
            {/* Overview */}
            <section aria-labelledby="overview-heading" className="mb-10">
              <h2 id="overview-heading" className="font-serif text-2xl font-bold text-primary-text mb-4">
                Overview
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon={Smile} label="Mood entries" value={String(summary.overview.mood_entries)} hint="Recorded in this period" tone="bg-soft-mint text-primary-green" />
                <StatCard icon={Heart} label="Habits tracked" value={String(summary.overview.active_habits)} hint="Currently active" tone="bg-soft-sage/60 text-primary-green" />
                <StatCard icon={TrendingUp} label="Habit completion" value={pctLabel(summary.overview.habit_completion_rate_percent)} hint={`${summary.habits.completed} of ${summary.habits.expected} expected opportunities`} tone="bg-soft-sage/25 text-primary-green" />
                <StatCard icon={CalendarDays} label="Days with mood check-ins" value={String(summary.overview.days_with_mood)} hint={summary.range.days ? `Out of ${summary.range.days} days` : 'All recorded days'} tone="bg-soft-mint text-primary-green" />
              </div>
            </section>

            {/* Insights - plain summaries of recorded activity */}
            {summary.insights?.length > 0 && (
              <section aria-labelledby="insights-heading" className="mb-10">
                <h2 id="insights-heading" className="section-title mb-1">
                  Insights
                </h2>
                <p className="caption mb-4">{summary.insights_note}</p>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {summary.insights.map((insight) => (
                    <li key={insight.text} className="card card-pad flex items-start gap-3">
                      <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary-green" aria-hidden="true" />
                      <span className="text-body-sm text-primary-text">{insight.text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Mood analytics */}
            <section aria-labelledby="mood-heading" className="mb-10">
              <div className="flex items-baseline justify-between gap-3 mb-4">
                <h2 id="mood-heading" className="font-serif text-2xl font-bold text-primary-text">Mood analytics</h2>
                <p className="text-sm text-secondary-text" role="status">
                  Average mood:{' '}
                  <span className="font-semibold text-primary-text">
                    {summary.moods.average_mood === null ? 'N/A' : `${summary.moods.average_mood} / 5`}
                  </span>
                </p>
              </div>

              {summary.moods.total_entries === 0 ? (
                <EmptyState icon={Smile} title="No mood check-ins in this period" text="Record your mood in the Mood Tracker and it will appear here." />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border border-soft-border">
                    <h3 className="font-serif text-lg font-bold text-primary-text mb-1">Mood over time</h3>
                    <p className="text-xs text-secondary-text mb-4">
                      {summary.range.trend_granularity === 'daily' ? 'Daily average' : 'Weekly average'} of your recorded mood (1 = very sad, 5 = very happy). Gaps mean no check-in.
                    </p>
                    <div
                      role="img"
                      aria-label={`Mood trend chart with ${summary.moods.trend.filter((p) => p.entries > 0).length} periods of check-ins. Average mood is ${summary.moods.average_mood ?? 'not available'}.`}
                      className="h-64"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={moodChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                          <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                          <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} />
                          <Tooltip
                            formatter={(value) => [value === null ? 'No check-in' : `${value} / 5`, 'Average mood']}
                          />
                          <Line type="monotone" dataKey="average" stroke="#166534" strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border border-soft-border">
                    <h3 className="font-serif text-lg font-bold text-primary-text mb-1">Mood distribution</h3>
                    <p className="text-xs text-secondary-text mb-4">
                      How often each mood level was recorded in this period.
                    </p>
                    <div
                      role="img"
                      aria-label={`Mood distribution: ${distributionData.map((d) => `${d.label} ${d.count}`).join(', ')}.`}
                      className="h-64"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={distributionData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                          <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(value) => [`${value} entries`, 'Count']} />
                          <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                            {distributionData.map((d) => (
                              <Cell key={d.level} fill={MOOD_COLORS[d.level]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Habit analytics */}
            <section aria-labelledby="habit-heading" className="mb-10">
              <div className="flex items-baseline justify-between gap-3 mb-4">
                <h2 id="habit-heading" className="font-serif text-2xl font-bold text-primary-text">Habit analytics</h2>
                <p className="text-sm text-secondary-text">
                  {summary.habits.completed} completed / {summary.habits.expected} expected
                </p>
              </div>

              {summary.habits.active_habits === 0 ? (
                <EmptyState icon={Heart} title="No active habits" text="Create a habit in Healthy Habits and its progress will appear here." />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border border-soft-border">
                    <h3 className="font-serif text-lg font-bold text-primary-text mb-1">Completion by habit</h3>
                    <p className="text-xs text-secondary-text mb-4">
                      Completed opportunities compared with expected opportunities, respecting each habit's daily or weekly frequency.
                    </p>
                    <ul className="space-y-4">
                      {summary.habits.habits.map((h) => (
                        <li key={h.id}>
                          <div className="flex items-center justify-between gap-2 text-sm mb-1.5">
                            <span className="font-medium text-primary-text truncate">{h.name}</span>
                            <span className="text-secondary-text flex-shrink-0">
                              {h.completed}/{h.expected} · {pctLabel(h.completion_rate_percent)}
                            </span>
                          </div>
                          <div className="w-full bg-soft-mint rounded-full h-2 overflow-hidden" aria-hidden="true">
                            <div
                              className="h-full bg-primary-green rounded-full"
                              style={{ width: `${Math.min(100, h.completion_rate_percent ?? 0)}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-secondary-text mt-1">
                            {h.frequency === 'weekly' ? 'Weekly habit' : 'Daily habit'} · {h.category}
                          </p>
                        </li>
                      ))}
                      {summary.habits.habits.length === 0 && (
                        <li className="text-sm text-secondary-text">No habit data for this period.</li>
                      )}
                    </ul>
                  </div>

                  <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border border-soft-border">
                    <h3 className="font-serif text-lg font-bold text-primary-text mb-1">Completed habits over time</h3>
                    <p className="text-xs text-secondary-text mb-4">
                      Number of habit completions recorded per {summary.range.trend_granularity === 'daily' ? 'day' : 'week'}.
                    </p>
                    <div
                      role="img"
                      aria-label={`Habit completions chart: ${summary.habits.activity.reduce((sum, a) => sum + a.completed, 0)} completions across the selected period.`}
                      className="h-56"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={summary.habits.activity} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                          <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(value) => [`${value} completions`, 'Completed']} />
                          <Bar dataKey="completed" fill="#2F855A" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <h3 className="font-serif text-lg font-bold text-primary-text mt-6 mb-1">Consistency</h3>
                    <p className="text-xs text-secondary-text mb-3">
                      Completions by weekday{summary.habits.most_active_weekday ? ` - most recorded on ${summary.habits.most_active_weekday}` : ''}. Activity counts only, not a health measure.
                    </p>
                    <div className="grid grid-cols-7 gap-1.5" aria-label="Habit completions by weekday">
                      {summary.habits.by_weekday.map((d) => (
                        <div key={d.weekday} className="text-center bg-background-soft rounded-lg py-2">
                          <p className="text-[11px] text-secondary-text">{d.label}</p>
                          <p className="text-sm font-semibold text-primary-text">{d.completed}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Activity history */}
            <section aria-labelledby="activity-heading">
              <h2 id="activity-heading" className="font-serif text-2xl font-bold text-primary-text mb-4">
                Activity history
              </h2>
              <div className="bg-white rounded-2xl shadow-sm border border-soft-border overflow-hidden">
                {activityLoading && (
                  <p className="p-6 text-secondary-text text-sm flex items-center gap-2" aria-busy="true">
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Loading activity…
                  </p>
                )}
                {!activityLoading && activityError && (
                  <p className="p-6 text-red-700 text-sm" role="alert">{activityError}</p>
                )}
                {!activityLoading && !activityError && activity && activity.items.length === 0 && (
                  <p className="p-6 text-secondary-text text-sm">
                    No mood check-ins or habit completions in this period yet.
                  </p>
                )}
                {!activityLoading && !activityError && activity && activity.items.length > 0 && (
                  <ul className="divide-y divide-soft-border">
                    {activity.items.map((item) => (
                      <li key={`${item.kind}-${item.id}`} className="flex items-start gap-3 px-5 py-4">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${item.kind === 'mood' ? 'bg-soft-mint text-primary-green' : 'bg-soft-sage text-primary-green'}`} aria-hidden="true">
                          {item.kind === 'mood' ? <Smile className="w-4 h-4" /> : <ClipboardList className="w-4 h-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-primary-text">
                            {item.kind === 'mood' ? `Mood check-in: ${item.label}` : `Habit completed: ${item.label}`}
                          </p>
                          {item.detail && <p className="text-sm text-secondary-text truncate">{item.detail}</p>}
                        </div>
                        <time className="text-xs text-secondary-text flex-shrink-0" dateTime={item.date}>
                          {formatDate(item.date)}
                        </time>
                      </li>
                    ))}
                  </ul>
                )}

                {activity && activity.total_pages > 1 && (
                  <nav aria-label="Activity pages" className="flex items-center justify-between gap-3 px-5 py-3 border-t border-soft-border">
                    <button
                      onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                      disabled={activityPage <= 1}
                      className="inline-flex items-center gap-1 text-sm px-3 py-2 rounded-lg border border-soft-border text-primary-text disabled:opacity-40 hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Previous
                    </button>
                    <span className="text-xs text-secondary-text">
                      Page {activity.page} of {activity.total_pages} · {activity.total} items
                    </span>
                    <button
                      onClick={() => setActivityPage((p) => Math.min(activity.total_pages, p + 1))}
                      disabled={activityPage >= activity.total_pages}
                      className="inline-flex items-center gap-1 text-sm px-3 py-2 rounded-lg border border-soft-border text-primary-text disabled:opacity-40 hover:bg-background-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                    >
                      Next <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </nav>
                )}
              </div>
              <p className="text-xs text-secondary-text mt-3 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Self-care sessions are not listed because the app does not store them. Time filters use UTC calendar dates, matching how mood and habit dates are stored.
              </p>
            </section>
          </>
        )}
      </div>
    </main>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof Activity
  label: string
  value: string
  hint: string
  tone: string
}) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-soft-border">
      <div className="flex items-center gap-2 mb-3">
        <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${tone}`} aria-hidden="true">
          <Icon className="w-4 h-4" />
        </span>
        <p className="text-sm text-secondary-text">{label}</p>
      </div>
      <p className="font-serif text-3xl font-bold text-primary-text">{value}</p>
      <p className="text-xs text-secondary-text mt-1">{hint}</p>
    </div>
  )
}

function EmptyState({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Activity
  title: string
  text: string
}) {
  return (
    <div className="bg-white rounded-2xl p-8 shadow-sm border border-soft-border text-center">
      <Icon className="w-9 h-9 text-secondary-text mx-auto mb-3" aria-hidden="true" />
      <h3 className="font-serif text-lg font-bold text-primary-text mb-1">{title}</h3>
      <p className="text-secondary-text text-sm">{text}</p>
    </div>
  )
}
