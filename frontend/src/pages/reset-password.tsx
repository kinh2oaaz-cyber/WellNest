import React from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/api'

export const ResetPassword = () => {
  const [checking, setChecking] = React.useState(true)
  const [hasSession, setHasSession] = React.useState(false)
  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [done, setDone] = React.useState(false)
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    // The recovery link signs the user in with a short-lived session.
    let active = true
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        setHasSession(Boolean(data.session))
        setChecking(false)
      })
      .catch(() => {
        if (!active) return
        setHasSession(false)
        setChecking(false)
      })
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) {
        setHasSession(true)
        setChecking(false)
      }
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message || 'Could not update your password. The link may have expired.')
      } else {
        setDone(true)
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
        <h2 className="font-serif text-2xl font-bold text-primary-text mb-4">Choose a new password</h2>

        {checking && <p className="text-sm text-secondary-text">Checking your reset link…</p>}

        {!checking && done && (
          <div>
            <p className="text-sm text-green-800 mb-6" role="status">
              Your password has been updated. You can now sign in with your new password.
            </p>
            <Link to="/signin" className="text-sm text-green-800 underline underline-offset-2 font-medium">
              Go to sign in
            </Link>
          </div>
        )}

        {!checking && !done && !hasSession && (
          <div>
            <p className="text-sm text-secondary-text mb-6" role="alert">
              This reset link is invalid or has expired. Please request a new one.
            </p>
            <Link to="/forgot-password" className="text-sm text-green-800 underline underline-offset-2 font-medium">
              Request a new link
            </Link>
          </div>
        )}

        {!checking && !done && hasSession && (
          <form className="space-y-4 text-left" onSubmit={handleSubmit}>
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <div>
              <label htmlFor="new-password" className="font-serif text-sm text-gray-600 mb-1 block">
                New password
              </label>
              <input
                id="new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-input-border focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-100 px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="confirm-password" className="font-serif text-sm text-gray-600 mb-1 block">
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                className="w-full rounded-lg border border-input-border focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-100 px-3 py-2"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-green-800 text-white font-medium py-2 px-4 hover:bg-green-900 transition-colors disabled:opacity-50"
            >
              {loading ? 'Updating…' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
