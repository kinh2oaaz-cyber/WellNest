import React from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { SignIn } from './pages/signin'
import { SignUp } from './pages/signup'
import { Home } from './pages/home'
import { About } from './pages/about'
import { Explore } from './pages/explore'
import { HealthLibrary } from './pages/library'
import { Contact } from './pages/contact'
import { Dashboard } from './pages/dashboard'
import { Moods } from './pages/moods'
import { Habits } from './pages/habits'
import { SelfCare } from './pages/selfcare'
import { ArticleDetail } from './pages/article'
import { AIAssistant } from './pages/ai'
import { Analytics } from './pages/analytics'
import { ForgotPassword } from './pages/forgot-password'
import { ResetPassword } from './pages/reset-password'
import { appBasePath, supabase } from './services/api'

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

const AppContent = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [authChecked, setAuthChecked] = React.useState(false)
  const [authError, setAuthError] = React.useState<string | null>(null)
  const [authRetry, setAuthRetry] = React.useState(0)

  // Authentication guard for protected pages, using the Supabase session.
  // The access token is verified server-side again on every API request.
  React.useEffect(() => {
    const currentPath = location.pathname
    const isPublicPage = isPublicPath(currentPath)

    if (isPublicPage) {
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
        if (!data.session) navigate('/signin', { replace: true })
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

  const isAuthPage = ['/signin', '/signup', '/forgot-password', '/reset-password'].includes(location.pathname)
  const isPublicPage = isPublicPath(location.pathname)

  return (
    <div className="min-h-screen bg-background-soft">
      <nav className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto py-4 px-6 flex items-center justify-between flex-wrap">
          <a href="/" className="font-serif text-2xl font-bold text-gray-900">WellNest</a>

          <div className="hidden md:flex items-center gap-4">
            <a href="/" className="font-serif text-gray-600 hover:text-green-800 transition-colors">Home</a>
            <a href="/about" className="font-serif text-gray-600 hover:text-green-800 transition-colors">About</a>
            <a href="/explore" className="font-serif text-gray-600 hover:text-green-800 transition-colors">Explore</a>
            <a href="/library" className="font-serif text-gray-600 hover:text-green-800 transition-colors">Health Library</a>
            <a href="/self-care" className="font-serif text-gray-600 hover:text-green-800 transition-colors">Self-Care</a>
          </div>

          <div className="flex items-center gap-3">
            {!isAuthPage ? (
              <>
                <a href="/dashboard" className="font-serif text-gray-600 hover:text-green-800 transition-colors">Dashboard</a>
                <a href="/moods" className="font-serif text-gray-600 hover:text-green-800 transition-colors">Mood Tracker</a>
                <a href="/habits" className="font-serif text-gray-600 hover:text-green-800 transition-colors">Healthy Habits</a>
                <a href="/ai" className="font-serif text-gray-600 hover:text-green-800 transition-colors">WellNest AI</a>
                <a href="/analytics" className="font-serif text-gray-600 hover:text-green-800 transition-colors">Analytics</a>
                <button
                  onClick={() => {
                    // Revokes the Supabase refresh token and clears the local session.
                    supabase.auth.signOut().finally(() => {
                      navigate('/signin', { replace: true })
                    })
                  }}
                  className="font-serif text-sm text-green-800 hover:text-red-600 transition-colors"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <a href="/signin" className="font-serif text-gray-600 hover:text-green-800 transition-colors">Sign In</a>
                <a href="/signup" className="font-serif text-gray-600 hover:text-green-800 transition-colors">Sign Up</a>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="py-6">
        {/* Avoid flashing protected content while auth is being verified */}
        {!isPublicPage && !authChecked ? (
          <div className="max-w-3xl mx-auto p-8 text-secondary-text">Checking your session...</div>
        ) : !isPublicPage && authError ? (
          <div className="max-w-3xl mx-auto p-8">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <h2 className="font-serif text-xl font-bold text-primary-text mb-2">Session check unavailable</h2>
              <p className="text-secondary-text mb-4">{authError}</p>
              <button
                onClick={() => setAuthRetry((n) => n + 1)}
                className="bg-primary-green text-white px-4 py-2 rounded-lg font-medium hover:opacity-90"
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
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
          </Routes>
        )}
      </main>
    </div>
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
