import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, Leaf, LogOut, Menu, Search, X } from 'lucide-react'
import { supabase } from '../../services/api'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { useHaptics, useLongPress, useScrollDirection } from '../../hooks/useNavBehavior'
import { useOpenSearch } from '../navigation/CommandPalette'
import {
  APP_NAV,
  isAppPath,
  PUBLIC_NAV,
  WELLNESS_NAV,
  type NavItem,
} from '../../navigation/navModel'
import logo from '../../assets/wellnest-logo.png'

const AUTH_PAGES = ['/signin', '/signup', '/forgot-password', '/reset-password']

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'group inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-body-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green',
    isActive
      ? 'bg-soft-mint font-semibold text-primary-green'
      : 'text-secondary-text hover:bg-white/70 hover:text-primary-green',
  ].join(' ')

const menuItemClass = ({ isActive }: { isActive: boolean }) =>
  [
    'flex items-center gap-2 rounded-control px-3 py-2 text-body-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green',
    isActive
      ? 'bg-soft-mint font-semibold text-primary-green'
      : 'text-secondary-text hover:bg-background-soft hover:text-primary-text',
  ].join(' ')

export const Header = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const openSearch = useOpenSearch()
  const haptic = useHaptics()
  const isShrunk = useScrollDirection()
  const isApp = isAppPath(location.pathname)

  const [email, setEmail] = useState<string | null>(null)
  const [wellnessOpen, setWellnessOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [goalCount, setGoalCount] = useState(0)

  const menuRef = useFocusTrap<HTMLDivElement>(menuOpen, () => setMenuOpen(false))
  const menuButtonRef = useRef<HTMLButtonElement | null>(null)

  const signedIn = Boolean(email)
  const isAuthPage = AUTH_PAGES.includes(location.pathname)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // Meaningful badge: active wellness goals (real count).
  useEffect(() => {
    if (!email) {
      setGoalCount(0)
      return
    }
    let active = true
    import('../../services/api').then(({ apiFetch }) =>
      apiFetch('/api/v1/wellness/goals')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data) {
            setGoalCount((data.goals || []).filter((g: { status: string }) => g.status === 'active').length)
          }
        })
        .catch(() => undefined)
    )
    return () => {
      active = false
    }
  }, [email, location.pathname])

  useEffect(() => {
    setWellnessOpen(false)
    setAccountOpen(false)
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWellnessOpen(false)
        setAccountOpen(false)
      }
    }
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest('[data-nav-menu]')) {
        setWellnessOpen(false)
        setAccountOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick)
    }
  }, [])

  const onNavClick = (to: string) => {
    haptic()
    if (location.pathname === to) window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    navigate('/signin', { replace: true })
  }

  const initials = (email || '').split('@')[0].slice(0, 2).toUpperCase()
  const desktopItems: NavItem[] = isApp ? APP_NAV : PUBLIC_NAV

  const menuTabLongPress = useLongPress(() => {
    haptic(15)
    openSearch()
  })

  const mobileTabs = isApp
    ? APP_NAV.slice(0, 4)
    : PUBLIC_NAV.filter((item) => ['/', '/library', '/self-care'].includes(item.to))

  return (
    <>
      <header
        className={`sticky top-0 z-40 bg-background-soft/95 backdrop-blur transition-all duration-300 ${
          isShrunk ? 'py-1.5' : 'py-3 sm:py-4'
        }`}
      >
        <div
          className={`page-container flex flex-wrap items-center justify-between gap-2 rounded-full border border-soft-border bg-surface-white/90 px-3 shadow-card transition-all duration-300 sm:gap-3 sm:px-5 ${
            isShrunk ? 'py-1.5' : 'py-2'
          }`}
        >
          <Link
            to={isApp ? '/dashboard' : '/'}
            onClick={() => onNavClick(isApp ? '/dashboard' : '/')}
            className="flex items-center gap-2 rounded py-0 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
            aria-label={isApp ? 'WellNest dashboard' : 'WellNest home'}
          >
            <img
              src={logo}
              alt="WellNest"
              className={`w-auto transition-all duration-300 ${isShrunk ? 'h-8' : 'h-9 sm:h-10'}`}
              width={640}
              height={322}
            />
            {isApp && (
              <span className="hidden rounded-full bg-soft-mint px-2 py-0.5 text-caption font-medium text-primary-green sm:inline">
                App
              </span>
            )}
          </Link>

          {/* Desktop navigation: public site or authenticated app */}
          <nav aria-label={isApp ? 'Application' : 'Primary'} className="hidden items-center gap-1 lg:flex">
            {desktopItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={navLinkClass}
                onClick={() => onNavClick(item.to)}
              >
                <item.icon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5" aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}

            {/* Public pages: signed-in visitors get a grouped shortcut to their tools. */}
            {!isApp && signedIn && (
              <div className="relative" data-nav-menu>
                <button
                  type="button"
                  onClick={() => {
                    haptic()
                    setWellnessOpen((open) => !open)
                  }}
                  aria-expanded={wellnessOpen}
                  aria-haspopup="true"
                  className="group inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-body-sm font-medium text-secondary-text transition-colors hover:bg-white/70 hover:text-primary-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                >
                  <Leaf className="h-4 w-4 transition-transform duration-200 group-hover:-rotate-6" aria-hidden="true" />
                  Wellness
                  {goalCount > 0 && (
                    <span className="badge badge-success !px-1.5 !py-0.5" aria-label={`${goalCount} active goals`}>
                      {goalCount}
                    </span>
                  )}
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${wellnessOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
                {wellnessOpen && (
                  <div role="menu" aria-label="Wellness tools" className="absolute right-0 mt-2 w-56 rounded-card border border-soft-border bg-surface-white p-2 shadow-soft animate-fade-in">
                    {WELLNESS_NAV.map((item) => (
                      <NavLink key={item.to} to={item.to} role="menuitem" className={menuItemClass} onClick={() => onNavClick(item.to)}>
                        <item.icon className="h-4 w-4" aria-hidden="true" /> {item.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                haptic()
                openSearch()
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-soft-border text-secondary-text transition-colors hover:border-primary-green hover:text-primary-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
              aria-label="Search (Ctrl+K)"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            {signedIn ? (
              <div className="relative hidden lg:block" data-nav-menu>
                <button
                  type="button"
                  onClick={() => setAccountOpen((open) => !open)}
                  aria-expanded={accountOpen}
                  aria-haspopup="true"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-soft-mint text-caption font-semibold text-primary-green transition-colors hover:bg-soft-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green"
                  aria-label="Account menu"
                >
                  {initials || 'WN'}
                </button>
                {accountOpen && (
                  <div role="menu" aria-label="Account" className="absolute right-0 mt-2 w-64 rounded-card border border-soft-border bg-surface-white p-2 shadow-soft animate-fade-in">
                    <p className="truncate px-3 py-2 text-caption text-secondary-text" title={email || ''}>
                      {email}
                    </p>
                    <button type="button" role="menuitem" onClick={signOut} className="flex w-full items-center gap-2 rounded-control px-3 py-2 text-body-sm text-secondary-text transition-colors hover:bg-background-soft hover:text-primary-text">
                      <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden items-center gap-2 lg:flex">
                <Link to="/signin" className="btn btn-ghost">Sign In</Link>
                <Link to="/signup" className="btn btn-primary">Sign Up</Link>
              </div>
            )}

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-soft-border text-secondary-text transition-colors hover:border-primary-green hover:text-primary-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu sheet */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-primary-text/40 backdrop-blur-sm animate-fade-in" onClick={() => setMenuOpen(false)} aria-hidden="true" />
          <div
            id="mobile-menu"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            tabIndex={-1}
            className="absolute right-0 top-0 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto bg-surface-white p-5 pb-24 shadow-soft animate-fade-in focus:outline-none"
          >
            <div className="mb-5 flex items-center justify-between">
              <img src={logo} alt="WellNest" className="h-8 w-auto" width={640} height={322} />
              <button type="button" onClick={() => setMenuOpen(false)} className="rounded-full p-2 text-secondary-text hover:bg-soft-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-green" aria-label="Close navigation menu">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {signedIn && (
              <nav aria-label="Your wellness" className="mb-4">
                <p className="mb-2 px-3 text-caption font-semibold uppercase tracking-wide text-secondary-text">Your wellness</p>
                {APP_NAV.map((item) => (
                  <NavLink key={item.to} to={item.to} className={menuItemClass}>
                    <item.icon className="h-4 w-4" aria-hidden="true" /> {item.label}
                  </NavLink>
                ))}
              </nav>
            )}

            <nav aria-label="Discover" className="mb-4">
              <p className="mb-2 px-3 text-caption font-semibold uppercase tracking-wide text-secondary-text">Discover</p>
              {[...PUBLIC_NAV, { to: '/contact', label: 'Contact', icon: PUBLIC_NAV[0].icon }].map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} className={menuItemClass}>
                  <item.icon className="h-4 w-4" aria-hidden="true" /> {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-auto border-t border-soft-border pt-4">
              {signedIn ? (
                <>
                  <p className="mb-2 truncate px-3 text-caption text-secondary-text">{email}</p>
                  <button type="button" onClick={signOut} className="btn btn-secondary w-full">
                    <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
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
        </div>
      )}

      {/* Mobile bottom navigation (hidden on auth pages = focus mode) */}
      {!isAuthPage && (
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-soft-border bg-surface-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        >
          <ul className="mx-auto flex max-w-md items-stretch justify-between px-2">
            {mobileTabs.map((item) => (
              <li key={item.to} className="flex-1">
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => onNavClick(item.to)}
                  className={({ isActive }) =>
                    `flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                      isActive ? 'text-primary-green' : 'text-secondary-text hover:text-primary-green'
                    }`
                  }
                >
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                  {item.label}
                </NavLink>
              </li>
            ))}
            <li className="flex-1">
              <button
                type="button"
                onClick={() => {
                  haptic()
                  openSearch()
                }}
                className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-secondary-text transition-colors hover:text-primary-green"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
                Search
              </button>
            </li>
            <li className="flex-1">
              <button
                type="button"
                {...menuTabLongPress}
                onClick={() => {
                  haptic()
                  setMenuOpen(true)
                }}
                className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-secondary-text transition-colors hover:text-primary-green"
                aria-label="Menu (long press for search)"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
                Menu
              </button>
            </li>
          </ul>
        </nav>
      )}
    </>
  )
}
