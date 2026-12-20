import React from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/api'
import { AuthLayout } from '../components/auth/AuthLayout'
import { OAuthButtons } from '../components/auth/OAuthButtons'

export const SignIn = () => {
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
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
      window.location.assign(`${import.meta.env.BASE_URL}dashboard`)
    } catch {
      setError('Network error. Please try again.')
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to keep your wellness notes, habits and conversations together."
      footer={
        <>
          New to WellNest?{' '}
          <Link to="/signup" className="link">
            Create an account
          </Link>
        </>
      }
    >
      {error && (
        <div role="alert" className="mb-4 rounded-control bg-status-danger-soft px-3 py-2 text-body-sm text-status-danger">
          {error}
        </div>
      )}

      <OAuthButtons onError={setError} />

      <form className="space-y-4" onSubmit={handleLogin}>
        <div>
          <label htmlFor="signin-email" className="label">Email address</label>
          <input
            id="signin-email"
            className="input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@wellnest.example"
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="signin-password" className="label">Password</label>
            <Link to="/forgot-password" className="mb-1.5 text-caption font-medium text-primary-green hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="signin-password"
            className="input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            required
          />
        </div>

        <button className="btn btn-primary w-full" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
      </form>

      {redirect && (
        <p className="mt-4 text-center text-body-sm text-primary-green" role="status">
          Successfully signed in. Redirecting…
        </p>
      )}
    </AuthLayout>
  )
}
