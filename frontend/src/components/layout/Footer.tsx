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
    <footer className="mt-auto bg-primary-green text-white">
      <div className="page-container py-12">
        <div className="grid gap-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <span className="mb-4 inline-flex rounded-xl bg-white px-2.5 py-1.5">
              <img src={logo} alt="WellNest" className="h-9 w-auto" width={640} height={322} />
            </span>
            <p className="max-w-xs text-body-sm text-white/75">
              Feel better. Live better. Accessible wellness information, personal tools and
              supportive AI guidance in one calm place.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="mb-3 text-caption font-semibold uppercase tracking-wide text-soft-sage">
                {column.title}
              </h2>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={link.to + link.label}>
                    <Link
                      to={link.to}
                      className="rounded text-body-sm text-white/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-soft-sage"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-8 rounded-card border border-white/15 bg-white/5 p-4">
          <p className="flex items-start gap-2 text-caption text-white/75">
            <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-soft-sage" aria-hidden="true" />
            <span>
              WellNest provides general wellness education and self-care tools. It is not a hospital,
              clinic or emergency service, and it does not diagnose, treat or prescribe. Always seek
              the advice of a qualified healthcare professional for personal medical concerns, and
              contact local emergency services in an emergency. AI responses are generated and may
              be incomplete or inaccurate.
            </span>
          </p>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-2 text-caption text-white/60 sm:flex-row sm:items-center">
          <p className="flex items-center gap-1.5">
            <HeartPulse className="h-4 w-4 text-soft-sage" aria-hidden="true" />
            © {new Date().getFullYear()} WellNest. Feel better. Live better.
          </p>
          <p>
            Educational content only · Not medical advice ·{' '}
            <a
              href="https://icons8.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-white"
            >
              Icons by Icons8
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
