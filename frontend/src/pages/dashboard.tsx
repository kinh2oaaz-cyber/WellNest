import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  HeartPulse,
  Leaf,
  RotateCcw,
  Smile,
  Sparkles,
  Target,
  Wind,
} from 'lucide-react'
import { apiFetch } from '../services/api'
import leaves from '../assets/wellness-leaves.jpg'

type DashboardStats = {
  active_habits: number
  habits_completed_today: number
  habits_remaining_today: number
}

type Suggestion = {
  code: string
  title: string
  detail: string
  why: string
  state: string
  articles: { slug: string; title: string }[]
}

type WellnessGoal = {
  id: number
  code: string
  title: string
  detail: string | null
  status: 'active' | 'completed' | 'dismissed'
}

const QUICK_ACTIONS = [
  { to: '/moods', icon: Smile, label: 'Track mood' },
  { to: '/self-care', icon: Wind, label: 'Breathe' },
  { to: '/habits', icon: HeartPulse, label: 'Log habit' },
  { to: '/ai', icon: Sparkles, label: 'Ask AI' },
]

const Donut = ({ value }: { value: number }) => {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference
  return (
    <svg viewBox="0 0 140 140" className="h-36 w-36" role="img" aria-label={`${value}% of current-period habits completed`}>
      <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--color-soft-mint)" strokeWidth="12" />
      <circle
        cx="70" cy="70" r={radius} fill="none" stroke="var(--color-primary-green)" strokeWidth="12"
        strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
        transform="rotate(-90 70 70)"
      />
      <text x="70" y="66" textAnchor="middle" fill="var(--color-primary-text)" fontSize="26" fontWeight="700">{value}%</text>
      <text x="70" y="86" textAnchor="middle" fill="var(--color-secondary-text)" fontSize="10">complete</text>
    </svg>
  )
}

const ProgressBar = ({ value }: { value: number }) => (
  <div className="h-1.5 w-full overflow-hidden rounded-full bg-soft-mint" aria-hidden="true">
    <div className="h-full rounded-full bg-primary-green" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
  </div>
)

export const Dashboard = () => {
  const navigate = useNavigate()
  const [userName, setUserName] = useState('')
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [todayMood, setTodayMood] = useState<{ label: string; level: number } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [goals, setGoals] = useState<WellnessGoal[]>([])
  const [planLoading, setPlanLoading] = useState(true)
  const [planError, setPlanError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiFetch('/api/v1/dashboard')
      if (res.status === 401) {
        navigate('/signin', { replace: true })
        return
      }
      if (!res.ok) throw new Error(`status ${res.status}`)
      const data = await res.json()
      setUserName(data.user?.full_name || 'Wellness')
      setStats(data.stats ?? null)

      const today = new Date().toISOString().slice(0, 10)
      const moodRes = await apiFetch(`/api/v1/moods/?start_date=${today}&end_date=${today}`)
      if (moodRes.ok) {
        const moodData = await moodRes.json()
        const entry = (moodData.entries || [])[0]
        if (entry) setTodayMood({ label: entry.mood_label, level: entry.mood_level })
        else setTodayMood(null)
      }
    } catch {
      setError('We could not load your dashboard right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [navigate])

  const loadPlan = useCallback(async () => {
    setPlanLoading(true)
    setPlanError(null)
    try {
      const [guidanceRes, goalsRes] = await Promise.all([
        apiFetch('/api/v1/wellness/guidance'),
        apiFetch('/api/v1/wellness/goals'),
      ])
      if (!guidanceRes.ok || !goalsRes.ok) throw new Error('request failed')
      setSuggestions((await guidanceRes.json()).suggestions ?? [])
      setGoals((await goalsRes.json()).goals ?? [])
    } catch {
      setPlanError('We could not load your wellness plan right now.')
    } finally {
      setPlanLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    loadPlan()
  }, [load, loadPlan])

  const saveSuggestion = async (suggestion: Suggestion) => {
    const res = await apiFetch('/api/v1/wellness/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: suggestion.code, title: suggestion.title, detail: suggestion.detail }),
    })
    if (res.ok) loadPlan()
  }

  const dismissSuggestion = async (suggestion: Suggestion) => {
    const res = await apiFetch('/api/v1/wellness/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: suggestion.code, title: suggestion.title, detail: suggestion.detail }),
    })
    if (!res.ok) return
    const goal = await res.json()
    await apiFetch(`/api/v1/wellness/goals/${goal.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'dismissed' }),
    })
    loadPlan()
  }

  const updateGoalStatus = async (goal: WellnessGoal, status: 'completed' | 'dismissed') => {
    const res = await apiFetch(`/api/v1/wellness/goals/${goal.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (res.ok) loadPlan()
  }

  const firstName = userName.split(' ')[0]
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const initials = userName
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const activeHabits = stats?.active_habits ?? 0
  const completed = stats?.habits_completed_today ?? 0
  const remaining = stats?.habits_remaining_today ?? 0
  const progress = activeHabits > 0 ? Math.round((completed / activeHabits) * 100) : 0
  const activeGoals = goals.filter((g) => g.status === 'active')
  const newSuggestions = suggestions.filter((s) => s.state === 'new')
  const reminder = newSuggestions[0]

  return (
    <main className="min-h-screen">
      <div className="page-container">
        {/* Greeting */}
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-body-sm text-secondary-text">{greeting},</p>
            <h1 className="page-title">{loading ? 'Welcome back' : firstName || 'Welcome back'}</h1>
            <p className="body-text mt-1">
              You're doing great. Keep going for a healthier, happier you.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="badge badge-neutral">
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
            <span
              className="flex h-10 w-10 items-center justify-center rounded-full bg-soft-mint text-body-sm font-semibold text-primary-green"
              aria-label={`Signed in as ${userName || 'your account'}`}
            >
              {initials || 'WN'}
            </span>
          </div>
        </header>

        {error && (
          <div role="alert" className="card card-pad mb-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-body-sm text-status-danger">{error}</p>
            <button type="button" onClick={load} className="btn btn-secondary">
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Try again
            </button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          {/* Main column */}
          <div className="space-y-6">
            {/* Today's reminder */}
            <section className="relative overflow-hidden rounded-card border border-soft-border">
              <img src={leaves} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-ivory/95 via-ivory/85 to-ivory/40" aria-hidden="true" />
              <div className="relative p-6 sm:p-8">
                <p className="eyebrow mb-2">Today's reminder</p>
                <h2 className="mb-2 max-w-md font-serif text-title font-semibold text-primary-text">
                  {reminder ? reminder.title : 'A calmer mind leads to a brighter tomorrow.'}
                </h2>
                <p className="mb-5 max-w-md text-body-sm text-secondary-text">
                  {reminder ? reminder.detail : 'Take a two-minute breathing pause and let your shoulders drop.'}
                </p>
                <Link to="/self-care" className="btn btn-primary">
                  Take a deep breath <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* Daily wellness */}
            <section aria-labelledby="daily-heading">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="daily-heading" className="section-title">Your daily wellness</h2>
                <Link to="/analytics" className="text-body-sm font-medium text-primary-green hover:underline">View analytics</Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="card card-pad">
                  <div className="mb-2 flex items-center gap-2 text-primary-green"><HeartPulse className="h-4 w-4" aria-hidden="true" /><span className="text-caption font-medium">Habits today</span></div>
                  <p className="mb-2 text-title font-bold text-primary-text">{completed}<span className="text-body-sm font-normal text-secondary-text"> / {activeHabits}</span></p>
                  <ProgressBar value={activeHabits ? (completed / activeHabits) * 100 : 0} />
                  <p className="caption mt-2">{remaining} remaining</p>
                </div>

                <div className="card card-pad">
                  <div className="mb-2 flex items-center gap-2 text-primary-green"><Smile className="h-4 w-4" aria-hidden="true" /><span className="text-caption font-medium">Mood today</span></div>
                  <p className="mb-2 text-title font-bold text-primary-text">{todayMood ? todayMood.label : 'Not yet'}</p>
                  <ProgressBar value={todayMood ? (todayMood.level / 5) * 100 : 0} />
                  <p className="caption mt-2">{todayMood ? `Level ${todayMood.level} of 5` : 'Record how you feel'}</p>
                </div>

                <div className="card card-pad">
                  <div className="mb-2 flex items-center gap-2 text-primary-green"><Target className="h-4 w-4" aria-hidden="true" /><span className="text-caption font-medium">Wellness goals</span></div>
                  <p className="mb-2 text-title font-bold text-primary-text">{activeGoals.length}</p>
                  <ProgressBar value={activeGoals.length ? 60 : 0} />
                  <p className="caption mt-2">Saved for your plan</p>
                </div>

                <div className="card card-pad">
                  <div className="mb-2 flex items-center gap-2 text-primary-green"><BookOpen className="h-4 w-4" aria-hidden="true" /><span className="text-caption font-medium">Learn</span></div>
                  <p className="mb-2 text-title font-bold text-primary-text">Library</p>
                  <ProgressBar value={0} />
                  <Link to="/library" className="caption mt-2 inline-block text-primary-green hover:underline">Explore articles</Link>
                </div>
              </div>
            </section>

            {/* Wellness plan */}
            <section aria-labelledby="plan-heading">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id="plan-heading" className="section-title">Your wellness plan</h2>
                <button type="button" onClick={loadPlan} className="btn btn-ghost">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> Refresh
                </button>
              </div>

              {planLoading && <p className="body-text" aria-busy="true">Loading suggestions…</p>}

              {!planLoading && planError && (
                <div className="card card-pad" role="alert">
                  <p className="body-text mb-3">{planError}</p>
                  <button type="button" onClick={loadPlan} className="btn btn-secondary">Try again</button>
                </div>
              )}

              {!planLoading && !planError && (
                <>
                  {newSuggestions.length === 0 && activeGoals.length === 0 && (
                    <p className="body-text">Nothing needs your attention right now. Keep recording your mood and habits, and check back later.</p>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">
                    {newSuggestions.map((suggestion) => (
                      <article key={suggestion.code} className="card card-pad flex flex-col">
                        <h3 className="mb-1 text-body font-semibold text-primary-text">{suggestion.title}</h3>
                        <p className="mb-3 text-body-sm text-secondary-text">{suggestion.detail}</p>
                        <p className="mb-3 flex items-start gap-1.5 text-caption text-secondary-text">
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-primary-green" aria-hidden="true" />
                          <span><span className="font-medium text-primary-text">Why this suggestion: </span>{suggestion.why}</span>
                        </p>
                        {suggestion.articles.length > 0 && (
                          <div className="mb-4 flex flex-wrap gap-1.5">
                            {suggestion.articles.map((article) => (
                              <Link key={article.slug} to={`/library/${article.slug}`} className="badge badge-neutral hover:underline">
                                {article.title}
                              </Link>
                            ))}
                          </div>
                        )}
                        <div className="mt-auto flex flex-wrap gap-2">
                          <button type="button" onClick={() => saveSuggestion(suggestion)} className="btn btn-primary">Save goal</button>
                          <button type="button" onClick={() => dismissSuggestion(suggestion)} className="btn btn-ghost">Dismiss</button>
                        </div>
                      </article>
                    ))}
                  </div>

                  {activeGoals.length > 0 && (
                    <div className="mt-5">
                      <h3 className="mb-3 flex items-center gap-2 text-body font-semibold text-primary-text">
                        <Target className="h-4 w-4 text-primary-green" aria-hidden="true" /> Saved goals
                      </h3>
                      <ul className="space-y-2">
                        {activeGoals.map((goal) => (
                          <li key={goal.id} className="card flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <span className="text-body-sm font-medium text-primary-text">{goal.title}</span>
                            <span className="flex gap-2">
                              <button type="button" onClick={() => updateGoalStatus(goal, 'completed')} className="btn btn-secondary">Mark complete</button>
                              <button type="button" onClick={() => updateGoalStatus(goal, 'dismissed')} className="btn btn-ghost">Remove</button>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          {/* Side column */}
          <aside className="space-y-6">
            {/* Today's progress */}
            <section className="card card-pad" aria-labelledby="progress-heading">
              <div className="mb-2 flex items-center justify-between">
                <h2 id="progress-heading" className="text-body font-semibold text-primary-text">Today's progress</h2>
                <Link to="/analytics" className="text-caption text-primary-green hover:underline">Details</Link>
              </div>
              <div className="flex flex-col items-center">
                <Donut value={progress} />
                <p className="mt-2 text-center text-body-sm text-secondary-text">
                  {activeHabits === 0
                    ? 'No habits yet - create one to start tracking.'
                    : remaining === 0
                      ? "You're on track! All current habits are complete."
                      : `${remaining} habit${remaining === 1 ? '' : 's'} left in the current period.`}
                </p>
              </div>
            </section>

            {/* Quick actions */}
            <section className="card card-pad" aria-labelledby="actions-heading">
              <h2 id="actions-heading" className="mb-3 text-body font-semibold text-primary-text">Quick actions</h2>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_ACTIONS.map(({ to, icon: Icon, label }) => (
                  <Link
                    key={to + label}
                    to={to}
                    className="flex items-center gap-2 rounded-control border border-soft-border bg-background-soft px-3 py-2.5 text-body-sm font-medium text-primary-text transition-colors hover:border-primary-green hover:bg-soft-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                  >
                    <Icon className="h-4 w-4 text-primary-green" aria-hidden="true" /> {label}
                  </Link>
                ))}
              </div>
            </section>

            {/* Recommended */}
            <section className="card card-pad" aria-labelledby="recommended-heading">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="recommended-heading" className="text-body font-semibold text-primary-text">Recommended for you</h2>
                <Link to="/library" className="text-caption text-primary-green hover:underline">See all</Link>
              </div>
              {suggestions.flatMap((s) => s.articles).slice(0, 3).length === 0 ? (
                <p className="text-body-sm text-secondary-text">Explore the Health Library for wellness reading.</p>
              ) : (
                <ul className="space-y-2">
                  {suggestions.flatMap((s) => s.articles).slice(0, 3).map((article, index) => (
                    <li key={`${article.slug}-${index}`}>
                      <Link
                        to={`/library/${article.slug}`}
                        className="group flex items-center gap-3 rounded-control p-2 transition-colors hover:bg-background-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                      >
                        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-soft-mint text-primary-green" aria-hidden="true">
                          <BookOpen className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1 text-body-sm font-medium text-primary-text">{article.title}</span>
                        <ArrowRight className="h-4 w-4 flex-shrink-0 text-secondary-text transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Quote */}
            <section className="rounded-card border border-soft-border bg-soft-mint/60 p-6">
              <p className="font-serif text-body italic text-primary-text">
                "Progress, not perfection."
              </p>
            </section>

            {/* Explore tools */}
            <section className="card card-pad">
              <h2 className="mb-3 text-body font-semibold text-primary-text">More tools</h2>
              <ul className="space-y-1">
                {[
                  { to: '/analytics', icon: BarChart3, label: 'Progress Analytics' },
                  { to: '/ai', icon: Sparkles, label: 'WellNest AI' },
                  { to: '/habits', icon: CheckCircle2, label: 'Healthy Habits' },
                ].map(({ to, icon: Icon, label }) => (
                  <li key={to}>
                    <Link to={to} className="flex items-center gap-2 rounded-control px-2 py-2 text-body-sm text-secondary-text transition-colors hover:bg-background-soft hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green">
                      <Icon className="h-4 w-4 text-primary-green" aria-hidden="true" /> {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>

        <p className="mt-8 flex items-center gap-2 text-caption text-secondary-text">
          <Leaf className="h-4 w-4 text-primary-green" aria-hidden="true" />
          Wellness suggestions are general education based on your recorded activity - not a medical assessment.
        </p>
      </div>
    </main>
  )
}
