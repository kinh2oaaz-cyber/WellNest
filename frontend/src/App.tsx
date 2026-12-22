import React, { Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { appBasePath, supabase } from './services/api'
import { Header } from './components/layout/Header'
import { Footer } from './components/layout/Footer'
import { BackgroundVideo } from './components/layout/BackgroundVideo'
import { CommandPalette, SearchContext } from './components/navigation/CommandPalette'
import { usePageMeta } from './hooks/usePageMeta'
import { useScrollRestoration, useSwipeBack } from './hooks/useNavBehavior'
import { NotFound } from './pages/not-found'

// Route-level code splitting keeps the initial bundle small.
const Home = React.lazy(() => import('./pages/home').then((m) => ({ default: m.Home })))
const About = React.lazy(() => import('./pages/about').then((m) => ({ default: m.About })))
const Explore = React.lazy(() => import('./pages/explore').then((m) => ({ default: m.Explore })))
const HealthLibrary = React.lazy(() => import('./pages/library').then((m) => ({ default: m.HealthLibrary })))
const ArticleDetail = React.lazy(() => import('./pages/article').then((m) => ({ default: m.ArticleDetail })))
const Contact = React.lazy(() => import('./pages/contact').then((m) => ({ default: m.Contact })))
const SelfCare = React.lazy(() => import('./pages/selfcare').then((m) => ({ default: m.SelfCare })))
const SignIn = React.lazy(() => import('./pages/signin').then((m) => ({ default: m.SignIn })))
const SignUp = React.lazy(() => import('./pages/signup').then((m) => ({ default: m.SignUp })))
const ForgotPassword = React.lazy(() => import('./pages/forgot-password').then((m) => ({ default: m.ForgotPassword })))
const ResetPassword = React.lazy(() => import('./pages/reset-password').then((m) => ({ default: m.ResetPassword })))
const Dashboard = React.lazy(() => import('./pages/dashboard').then((m) => ({ default: m.Dashboard })))
const Moods = React.lazy(() => import('./pages/moods').then((m) => ({ default: m.Moods })))
const Habits = React.lazy(() => import('./pages/habits').then((m) => ({ default: m.Habits })))
const AIAssistant = React.lazy(() => import('./pages/ai').then((m) => ({ default: m.AIAssistant })))
const Analytics = React.lazy(() => import('./pages/analytics').then((m) => ({ default: m.Analytics })))

const PUBLIC_PAGES = [
  '/',
  '/about',
  '/explore',
  '/library',
  '/contact',
  '/self-care',
  '/signin',
  '/signup',
  '/forgot-password',
  '/reset-password',
]

// Public educational content (e.g. /library/{slug}) is accessible without registration.
const isPublicPath = (pathname: string) =>
  PUBLIC_PAGES.includes(pathname) || pathname.startsWith('/library/')

const RouteFallback = () => (
  <div className="page-container py-16 text-center" aria-busy="true" aria-live="polite">
    <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-soft-sage border-t-primary-green" aria-hidden="true" />
    <p className="text-body-sm text-secondary-text">Loading…</p>
  </div>
)

const AppContent = () => {
  const navigate = useNavigate()
  const location = useLocation()
  usePageMeta()
  useScrollRestoration()
  useSwipeBack()
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [authChecked, setAuthChecked] = React.useState(false)
  const [authError, setAuthError] = React.useState<string | null>(null)
  const [authRetry, setAuthRetry] = React.useState(0)

  // Authentication guard for protected pages, using the Supabase session.
  // The access token is verified server-side again on every API request.
  React.useEffect(() => {
    const currentPath = location.pathname
    if (isPublicPath(currentPath)) {
      setAuthChecked(true)
      setAuthError(null)
      return
    }

    let cancelled = false
    setAuthChecked(false)
    setAuthError(null)

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (cancelled) return
        setAuthChecked(true)
        if (error) {
          // Do not treat a temporary validation error as logged out.
          setAuthError('We could not confirm your session right now. Please try again.')
          return
        }
        if (!data.session) {
          // Remember the intended destination so sign-in can return there.
          navigate(`/signin?next=${encodeURIComponent(currentPath)}`, { replace: true })
        }
      })
      .catch(() => {
        if (cancelled) return
        setAuthChecked(true)
        setAuthError('We could not confirm your session right now. Please check your connection and try again.')
      })

    return () => {
      cancelled = true
    }
  }, [location.pathname, navigate, authRetry])

  // React to sign-out / expired sessions from anywhere in the app.
  const pathRef = React.useRef(location.pathname)
  pathRef.current = location.pathname
  React.useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session && !isPublicPath(pathRef.current)) navigate('/signin', { replace: true })
    })
    return () => data.subscription.unsubscribe()
  }, [navigate])

  const isPublicPage = isPublicPath(location.pathname)

  // Global search shortcut.
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <SearchContext.Provider value={() => setSearchOpen(true)}>
    <div className="flex min-h-screen flex-col bg-background-soft">
      <BackgroundVideo />
      <Header />

      {/* Bottom padding leaves room for the mobile tab bar. */}
      <div className="flex-1 pb-20 pt-6 sm:pt-8 lg:pb-8">
        {!isPublicPage && !authChecked ? (
          <div className="page-container py-12 text-body text-secondary-text" aria-busy="true">
            Checking your session…
          </div>
        ) : !isPublicPage && authError ? (
          <div className="page-container py-12">
            <div className="card card-pad max-w-xl">
              <h1 className="section-title mb-2">Session check unavailable</h1>
              <p className="body-text mb-4">{authError}</p>
              <button type="button" onClick={() => setAuthRetry((n) => n + 1)} className="btn btn-primary">
                Retry
              </button>
            </div>
          </div>
        ) : (
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/library" element={<HealthLibrary />} />
              <Route path="/library/:slug" element={<ArticleDetail />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/self-care" element={<SelfCare />} />
              <Route path="/signin" element={<SignIn />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/moods" element={<Moods />} />
              <Route path="/habits" element={<Habits />} />
              <Route path="/ai" element={<AIAssistant />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        )}
      </div>

      <Footer />
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
    </SearchContext.Provider>
  )
}

const App = () => {
  return (
    // basename keeps routing correct when served from /<repository>/ on GitHub Pages.
    <Router basename={appBasePath || undefined}>
      <AppContent />
    </Router>
  )
}

export default App
