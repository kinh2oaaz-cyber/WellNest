import React from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/api'

export const SignIn = () => {
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>()
  const [loading, setLoading] = React.useState(false)
  const [redirect, setRedirect] = React.useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) {
        setError(signInError.message || 'Login failed')
        setLoading(false)
        return
      }
      setRedirect(true)
      setLoading(false)
      // Full navigation so the protected-route guard starts from a clean state.
      // BASE_URL keeps this correct under a repository-based deployment (GitHub Pages).
      window.location.assign(`${import.meta.env.BASE_URL}dashboard`)
    } catch {
      setError('Network error. Please try again.')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-[100vh] bg-background-soft flex items-center justify-center">
      <div className="bg-white rounded-xl p-8 w-full max-w-md shadow-lg text-center">
        <h2 className="font-serif text-2xl font-bold text-gray-900 mb-4">Sign In</h2>

        {error && (
          <p className="font-serif text-gray-600 text-center mb-4">
            {error}
          </p>
        )}

        <form className="space-y-4" onSubmit={handleLogin}>

          <div>
            <label className="font-serif text-sm text-gray-600 mb-1">
              Email address
            </label>
            <input
              className="w-full rounded-lg border border-input-border focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-100 px-3 py-2"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@wellnest.example"
              required
            />
          </div>

          <div>
            <label className="font-serif text-sm text-gray-600 mb-1">
              Password
            </label>
            <input
              className="w-full rounded-lg border border-input-border focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-100 px-3 py-2"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button
            className="w-full rounded-lg bg-green-800 text-white font-medium py-2 px-4 hover:bg-green-900 transition-colors"
            type="submit"
          >
            {loading ? 'Sign In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-3 text-sm">
          <Link to="/forgot-password" className="text-green-800 underline underline-offset-2">
            Forgot password?
          </Link>
        </p>

        {redirect && (
          <p className="font-serif text-center text-green-800 mt-4">
            Successfully signed in! Redirecting...
          </p>
        )}

        {loading && (
          <p className="font-serif text-center text-gray-500 mt-4">
            Signing in...
          </p>
        )}
      </div>
    </main>
  )
}