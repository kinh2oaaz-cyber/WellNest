import React from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { TextInput } from '@astryxdesign/core/TextInput'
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
      // Return to the intended destination (internal paths only), else the dashboard.
      const next = new URLSearchParams(window.location.search).get('next')
      const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next.slice(1) : 'dashboard'
      // Full navigation so the protected-route guard starts from a clean state.
      window.location.assign(`${import.meta.env.BASE_URL}${safeNext}`)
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
        <TextInput
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          placeholder="name@wellnest.example"
          isRequired
        />

        <TextInput
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          placeholder="Your password"
          description="Forgot password? Use the link below."
          isRequired
        />

        <p className="-mt-2 text-right">
          <Link to="/forgot-password" className="text-caption font-medium text-primary-green hover:underline">
            Forgot password?
          </Link>
        </p>

        <Button
          label={loading ? 'Signing in…' : 'Sign In'}
          type="submit"
          variant="primary"
          width="100%"
          isLoading={loading}
        />
      </form>

      {redirect && (
        <p className="mt-4 text-center text-body-sm text-primary-green" role="status">
          Successfully signed in. Redirecting…
        </p>
      )}
    </AuthLayout>
  )
}
