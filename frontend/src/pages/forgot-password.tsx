import React from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/api'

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
    <main className="min-h-[100vh] bg-background-soft flex items-center justify-center px-4">
      <div className="bg-white rounded-xl p-8 w-full max-w-md shadow-lg text-center">
        <h2 className="font-serif text-2xl font-bold text-primary-text mb-4">Reset your password</h2>
        <p className="text-sm text-secondary-text mb-6">
          Enter the email address for your account and we will send you a reset link.
        </p>

        {error && <p className="text-sm text-red-700 mb-4" role="alert">{error}</p>}

        {submitted ? (
          <div>
            {/* Generic message: does not reveal whether the account exists. */}
            <p className="text-sm text-green-800 mb-6" role="status">
              If an account exists for that email, a password reset link has been sent.
              Check your inbox (and spam folder).
            </p>
            <Link to="/signin" className="text-sm text-green-800 underline underline-offset-2 font-medium">
              Back to sign in
            </Link>
          </div>
        ) : (
          <form className="space-y-4 text-left" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="reset-email" className="font-serif text-sm text-gray-600 mb-1 block">
                Email address
              </label>
              <input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="name@wellnest.example"
                className="w-full rounded-lg border border-input-border focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-100 px-3 py-2"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="w-full rounded-lg bg-green-800 text-white font-medium py-2 px-4 hover:bg-green-900 transition-colors disabled:opacity-50"
            >
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        )}

        {!submitted && (
          <p className="mt-4 text-sm">
            <Link to="/signin" className="text-green-800 underline underline-offset-2">
              Back to sign in
            </Link>
          </p>
        )}
      </div>
    </main>
  )
}
