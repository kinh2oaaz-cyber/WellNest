import React from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/api'
import { AuthLayout } from '../components/auth/AuthLayout'

export const ForgotPassword = () => {
  const [email, setEmail] = React.useState('')
  const [submitted, setSubmitted] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}reset-password`,
      })
      if (resetError) {
        setError('We could not send the reset email right now. Please try again.')
      } else {
        setSubmitted(true)
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email address for your account and we will send you a reset link."
      footer={
        <Link to="/signin" className="link">
          Back to sign in
        </Link>
      }
    >
      {error && (
        <div role="alert" className="mb-4 rounded-control bg-status-danger-soft px-3 py-2 text-body-sm text-status-danger">
          {error}
        </div>
      )}

      {submitted ? (
        <div role="status" className="rounded-control bg-status-success-soft px-4 py-3 text-body-sm text-status-success">
          If an account exists for that email, a password reset link has been sent. Check your
          inbox and spam folder.
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="reset-email" className="label">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="name@wellnest.example"
              className="input"
            />
          </div>
          <button type="submit" disabled={loading || !email.trim()} className="btn btn-primary w-full">
            {loading ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
