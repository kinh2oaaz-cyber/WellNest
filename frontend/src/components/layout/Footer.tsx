import { Link } from 'react-router-dom'
import { HeartPulse, ShieldCheck } from 'lucide-react'
import logo from '../../assets/wellnest-logo.png'

const COLUMNS = [
  {
    title: 'WellNest',
    links: [
      { to: '/', label: 'Home' },
      { to: '/about', label: 'About' },
      { to: '/explore', label: 'Explore' },
      { to: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Wellness',
    links: [
      { to: '/library', label: 'Health Library' },
      { to: '/self-care', label: 'Self-Care Center' },
      { to: '/moods', label: 'Mood Tracker' },
      { to: '/habits', label: 'Healthy Habits' },
    ],
  },
  {
    title: 'Your account',
    links: [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/ai', label: 'WellNest AI' },
      { to: '/analytics', label: 'Progress Analytics' },
      { to: '/signin', label: 'Sign In' },
    ],
  },
]

export const Footer = () => {
  return (
    <footer className="mt-auto border-t border-soft-border bg-surface-white">
      <div className="page-container py-10">
        <div className="grid gap-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <img src={logo} alt="WellNest" className="mb-3 h-10 w-auto" width={640} height={322} />
            <p className="max-w-xs text-body-sm text-secondary-text">
              Feel better. Live better. Accessible wellness information, personal tools and
              supportive AI guidance in one calm place.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="mb-3 text-body-sm font-semibold text-primary-text">{column.title}</h2>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={link.to + link.label}>
                    <Link
                      to={link.to}
                      className="rounded text-body-sm text-secondary-text transition-colors hover:text-primary-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-8 rounded-card border border-soft-border bg-background-soft p-4">
          <p className="flex items-start gap-2 text-caption text-secondary-text">
            <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary-green" aria-hidden="true" />
            <span>
              WellNest provides general wellness education and self-care tools. It is not a hospital,
              clinic or emergency service, and it does not diagnose, treat or prescribe. Always seek
              the advice of a qualified healthcare professional for personal medical concerns, and
              contact local emergency services in an emergency. AI responses are generated and may
              be incomplete or inaccurate.
            </span>
          </p>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-2 text-caption text-secondary-text sm:flex-row sm:items-center">
          <p className="flex items-center gap-1.5">
            <HeartPulse className="h-4 w-4 text-primary-green" aria-hidden="true" />
            © {new Date().getFullYear()} WellNest. Built for the STEM2Connect AI Hackathon 2026.
          </p>
          <p>Educational content only · Not medical advice</p>
        </div>
      </div>
    </footer>
  )
}
