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
  Wind,
} from 'lucide-react'
import { apiFetch } from '../services/api'

type DashboardStats = {
  active_habits: number
  habits_completed_today: number
  habits_remaining_today: number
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
