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

const SHORTCUTS = [
  { to: '/moods', icon: Smile, title: 'Mood Tracker', text: 'Record how you feel and review your history.' },
  { to: '/habits', icon: HeartPulse, title: 'Healthy Habits', text: 'Create habits, log progress and see summaries.' },
  { to: '/self-care', icon: Wind, title: 'Self-Care Center', text: 'Breathing, mindfulness and relaxation activities.' },
  { to: '/ai', icon: Sparkles, title: 'WellNest AI', text: 'Ask general wellness questions in plain language.' },
  { to: '/analytics', icon: BarChart3, title: 'Progress Analytics', text: 'Charts and summaries of your own activity.' },
  { to: '/library', icon: BookOpen, title: 'Health Library', text: 'Reliable educational articles from public sources.' },
]

export const Dashboard = () => {
  const navigate = useNavigate()
  const [userName, setUserName] = useState('')
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
    } catch {
      setError('We could not load your dashboard right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    load()
  }, [load])

  // ---- Wellness plan (guidance + personal goals) ----
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [goals, setGoals] = useState<WellnessGoal[]>([])
  const [planLoading, setPlanLoading] = useState(true)
  const [planError, setPlanError] = useState<string | null>(null)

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
    loadPlan()
  }, [loadPlan])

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

  return (
    <main className="min-h-screen">
      <div className="page-container">
        <header className="page-header">
          <span className="eyebrow">
            <Leaf className="h-4 w-4" aria-hidden="true" /> Dashboard
          </span>
          <h1 className="page-title">
            {loading ? 'Welcome back' : `Welcome back${userName ? `, ${userName.split(' ')[0]}` : ''}`}
          </h1>
          <p className="body-text max-w-2xl">
            A calm overview of your wellness tools. Everything here is based on your own data.
          </p>
        </header>

        {error && (
          <div role="alert" className="card card-pad mb-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-body-sm text-status-danger">{error}</p>
            <button type="button" onClick={load} className="btn btn-secondary">
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Try again
            </button>
          </div>
        )}

        {/* Overview - real data only */}
        <section aria-labelledby="overview-heading" className="mb-10">
          <h2 id="overview-heading" className="section-title mb-4">
            Today at a glance
          </h2>
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-3" aria-busy="true" aria-live="polite">
              {[0, 1, 2].map((i) => (
                <div key={i} className="card card-pad animate-pulse">
                  <div className="mb-3 h-3 w-1/2 rounded bg-soft-sage" />
                  <div className="h-7 w-1/3 rounded bg-soft-sage" />
                </div>
              ))}
              <span className="sr-only">Loading your overview…</span>
            </div>
          ) : stats ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="card card-pad">
                <p className="caption mb-1">Active habits</p>
                <p className="text-title font-bold text-primary-text">{stats.active_habits}</p>
              </div>
              <div className="card card-pad">
                <p className="caption mb-1">Completed today</p>
                <p className="text-title font-bold text-primary-green">{stats.habits_completed_today}</p>
              </div>
              <div className="card card-pad">
                <p className="caption mb-1">Remaining today</p>
                <p className="text-title font-bold text-secondary-green">{stats.habits_remaining_today}</p>
              </div>
            </div>
          ) : null}

          {!loading && stats && stats.active_habits === 0 && (
            <p className="mt-3 flex items-center gap-2 text-body-sm text-secondary-text">
              <CheckCircle2 className="h-4 w-4 text-primary-green" aria-hidden="true" />
              No habits yet - <Link to="/habits" className="link">create your first habit</Link> when you are ready.
            </p>
          )}
        </section>

        {/* Wellness plan - suggestions and personal goals */}
        <section aria-labelledby="plan-heading" className="mb-10">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="plan-heading" className="section-title">
              Your wellness plan
            </h2>
            <button type="button" onClick={loadPlan} className="btn btn-ghost">
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Refresh
            </button>
          </div>

          {planLoading && (
            <p className="body-text" aria-busy="true">
              Loading suggestions…
            </p>
          )}

          {!planLoading && planError && (
            <div className="card card-pad" role="alert">
              <p className="body-text mb-3">{planError}</p>
              <button type="button" onClick={loadPlan} className="btn btn-secondary">
                Try again
              </button>
            </div>
          )}

          {!planLoading && !planError && (
            <>
              {suggestions.filter((s) => s.state === 'new').length === 0 &&
                goals.filter((g) => g.status === 'active').length === 0 && (
                  <p className="body-text">
                    Nothing needs your attention right now. Keep recording your mood and habits,
                    and check back later.
                  </p>
                )}

              <div className="grid gap-4 md:grid-cols-2">
                {suggestions
                  .filter((s) => s.state === 'new')
                  .map((suggestion) => (
                    <article key={suggestion.code} className="card card-pad flex flex-col">
                      <h3 className="mb-1 text-body font-semibold text-primary-text">{suggestion.title}</h3>
                      <p className="mb-3 text-body-sm text-secondary-text">{suggestion.detail}</p>
                      <p className="mb-3 flex items-start gap-1.5 text-caption text-secondary-text">
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-primary-green" aria-hidden="true" />
                        <span>
                          <span className="font-medium text-primary-text">Why this suggestion: </span>
                          {suggestion.why}
                        </span>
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
                        <button type="button" onClick={() => saveSuggestion(suggestion)} className="btn btn-primary">
                          Save goal
                        </button>
                        <button type="button" onClick={() => dismissSuggestion(suggestion)} className="btn btn-ghost">
                          Dismiss
                        </button>
                      </div>
                    </article>
                  ))}
              </div>

              {goals.filter((g) => g.status === 'active').length > 0 && (
                <div className="mt-6">
                  <h3 className="mb-3 flex items-center gap-2 text-body font-semibold text-primary-text">
                    <Target className="h-4 w-4 text-primary-green" aria-hidden="true" /> Saved goals
                  </h3>
                  <ul className="space-y-2">
                    {goals
                      .filter((g) => g.status === 'active')
                      .map((goal) => (
                        <li key={goal.id} className="card flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <span className="text-body-sm font-medium text-primary-text">{goal.title}</span>
                          <span className="flex gap-2">
                            <button type="button" onClick={() => updateGoalStatus(goal, 'completed')} className="btn btn-secondary">
                              Mark complete
                            </button>
                            <button type="button" onClick={() => updateGoalStatus(goal, 'dismissed')} className="btn btn-ghost">
                              Remove
                            </button>
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>

        {/* Shortcuts */}
        <section aria-labelledby="shortcuts-heading">
          <h2 id="shortcuts-heading" className="section-title mb-4">
            Your wellness tools
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SHORTCUTS.map(({ to, icon: Icon, title, text }) => (
              <Link
                key={to}
                to={to}
                className="card group card-pad flex flex-col transition-shadow duration-200 hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
              >
                <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-control bg-soft-mint text-primary-green" aria-hidden="true">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mb-1 text-body font-semibold text-primary-text">{title}</h3>
                <p className="mb-4 flex-1 text-body-sm text-secondary-text">{text}</p>
                <span className="inline-flex items-center gap-1 text-body-sm font-medium text-primary-green">
                  Open <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
