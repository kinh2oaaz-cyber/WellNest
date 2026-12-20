import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, BookOpen, HeartPulse, Smile, Sparkles, Wind } from 'lucide-react'

const TOOLS = [
  { to: '/library', icon: BookOpen, title: 'Health Library', text: 'Searchable wellness articles with source attribution.' },
  { to: '/moods', icon: Smile, title: 'Mood Tracker', text: 'Daily check-ins, notes, calendar and trends.' },
  { to: '/habits', icon: HeartPulse, title: 'Healthy Habits', text: 'Your own habits, goals and progress logs.' },
  { to: '/self-care', icon: Wind, title: 'Self-Care Center', text: 'Breathing, mindfulness and relaxation activities.' },
  { to: '/ai', icon: Sparkles, title: 'WellNest AI', text: 'Plain-language answers with safety guardrails.' },
  { to: '/analytics', icon: BarChart3, title: 'Progress Analytics', text: 'Charts and summaries of your own activity.' },
]

export const Explore = () => {
  return (
    <main className="min-h-screen">
      <div className="page-container">
        <header className="page-header">
          <span className="eyebrow">Explore</span>
          <h1 className="page-title">Find the right tool for right now</h1>
          <p className="body-text max-w-2xl">
            Whether you want to read, reflect, breathe or ask a question, there is a calm place to start.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map(({ to, icon: Icon, title, text }) => (
            <Link
              key={to}
              to={to}
              className="card group card-pad flex flex-col transition-shadow duration-200 hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2"
            >
              <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-control bg-soft-mint text-primary-green" aria-hidden="true">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mb-1 text-body font-semibold text-primary-text">{title}</h2>
              <p className="mb-4 flex-1 text-body-sm text-secondary-text">{text}</p>
              <span className="inline-flex items-center gap-1 text-body-sm font-medium text-primary-green">
                Open <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  )
}
