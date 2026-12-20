import React from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/api'
import { AuthLayout } from '../components/auth/AuthLayout'
import { OAuthButtons } from '../components/auth/OAuthButtons'

export const SignUp = () => {
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [success, setSuccess] = React.useState(false)
  const [loading, setLoading] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    if (!name.trim()) {
      setError('Please enter your name')
      return
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address')
      return
    }
    if (!password.trim() || password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    setLoading(true)
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name } },
      })
      if (signUpError) {
        setError(signUpError.message || 'Registration failed')
        return
      }
      setSuccess(true)
      if (data.session) {
        window.location.assign(`${import.meta.env.BASE_URL}dashboard`)
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="A private space for your moods, habits and wellness learning."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/signin" className="link">
            Sign In
          </Link>
        </>
      }
    >
      {error && (
        <div role="alert" className="mb-4 rounded-control bg-status-danger-soft px-3 py-2 text-body-sm text-status-danger">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="mb-4 rounded-control bg-status-success-soft px-3 py-2 text-body-sm text-status-success">
          Account created! If email confirmation is enabled, check your inbox before signing in.
        </div>
      )}

      <OAuthButtons onError={setError} />

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="signup-name" className="label">Name</label>
          <input
            id="signup-name"
            className="input"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            required
          />
        </div>

        <div>
          <label htmlFor="signup-email" className="label">Email address</label>
          <input
            id="signup-email"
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
          <label htmlFor="signup-password" className="label">Password</label>
          <input
            id="signup-password"
            className="input"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            required
          />
        </div>

        <button className="btn btn-primary w-full" type="submit" disabled={loading}>
          {loading ? 'Creating account…' : 'Create Account'}
        </button>

        <p className="text-caption text-secondary-text">
          By creating an account you agree that WellNest is for general wellness education and does
          not replace professional medical care.
        </p>
      </form>
    </AuthLayout>
  )
}
