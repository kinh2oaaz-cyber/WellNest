import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, LogOut } from 'lucide-react'
import { supabase } from '../../services/api'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import logo from '../../assets/wellnest-logo.png'

const PUBLIC_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/explore', label: 'Explore' },
  { to: '/library', label: 'Health Library' },
  { to: '/self-care', label: 'Self-Care' },
]

const APP_LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/moods', label: 'Mood Tracker' },
  { to: '/habits', label: 'Healthy Habits' },
  { to: '/ai', label: 'WellNest AI' },
  { to: '/analytics', label: 'Analytics' },
]

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'rounded-full px-3 py-2 text-body-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green',
    isActive
      ? 'bg-soft-mint font-semibold text-primary-green'
      : 'text-secondary-text hover:bg-white/70 hover:text-primary-green',
  ].join(' ')

export const Header = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [sessionEmail, setSessionEmail] = useState<string | null>(null)
  const drawerRef = useFocusTrap<HTMLDivElement>(menuOpen, () => setMenuOpen(false))
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessionEmail(data.session?.user.email ?? null))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user.email ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // Close the mobile drawer on navigation.
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  const signOut = async () => {
    await supabase.auth.signOut()
    navigate('/signin', { replace: true })
  }

  const signedIn = Boolean(sessionEmail)

  return (
    <>
      <header className="relative z-40 bg-background-soft pt-3 sm:pt-4">
      <div className="page-container mb-3 flex flex-wrap items-center justify-between gap-3 rounded-full border border-soft-border bg-surface-white/90 px-4 py-2 shadow-card backdrop-blur sm:px-5">
        <Link
          to="/"
          className="flex items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
          aria-label="WellNest home"
        >
          <img src={logo} alt="WellNest" className="h-10 w-auto sm:h-11" width={640} height={322} />
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {PUBLIC_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {signedIn ? (
            <>
              <nav aria-label="Your wellness" className="flex items-center gap-1">
                {APP_LINKS.map((link) => (
                  <NavLink key={link.to} to={link.to} className={navLinkClass}>
                    {link.label}
                  </NavLink>
                ))}
              </nav>
              <button type="button" onClick={signOut} className="btn btn-secondary">
                <LogOut className="h-4 w-4" aria-hidden="true" /> Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/signin" className="btn btn-ghost">Sign In</Link>
              <Link to="/signup" className="btn btn-primary">Sign Up</Link>
            </>
          )}
        </div>

        {/* Mobile trigger */}
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setMenuOpen(true)}
          className="btn btn-secondary lg:hidden"
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      </header>

      {/* Mobile drawer (outside the blurred header so position:fixed is viewport-based) */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-primary-text/40 backdrop-blur-sm animate-fade-in"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            id="mobile-navigation"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            tabIndex={-1}
            className="absolute right-0 top-0 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto bg-surface-white p-5 shadow-soft animate-fade-in focus:outline-none"
          >
            <div className="mb-6 flex items-center justify-between">
              <img src={logo} alt="WellNest" className="h-9 w-auto" width={640} height={322} />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="rounded-full p-2 text-secondary-text hover:bg-soft-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Main" className="flex flex-col gap-1">
              {PUBLIC_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="my-5 divider" />

            {signedIn ? (
              <>
                <nav aria-label="Your wellness" className="flex flex-col gap-1">
                  {APP_LINKS.map((link) => (
                    <NavLink key={link.to} to={link.to} className={navLinkClass}>
                      {link.label}
                    </NavLink>
                  ))}
                </nav>
                <button type="button" onClick={signOut} className="btn btn-secondary mt-6 w-full">
                  <LogOut className="h-4 w-4" aria-hidden="true" /> Sign Out
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <Link to="/signin" className="btn btn-secondary w-full">Sign In</Link>
                <Link to="/signup" className="btn btn-primary w-full">Sign Up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
