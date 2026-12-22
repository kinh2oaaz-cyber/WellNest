import React from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { TextInput } from '@astryxdesign/core/TextInput'
import { supabase } from '../services/api'
import { AuthLayout } from '../components/auth/AuthLayout'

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
    <AuthLayout
      title="Choose a new password"
      subtitle="Pick something you will remember - at least 6 characters."
      footer={
        <Link to="/signin" className="link">
          Back to sign in
        </Link>
      }
    >
      {checking && <p className="body-text" aria-busy="true">Checking your reset link…</p>}

      {!checking && done && (
        <div role="status" className="rounded-control bg-status-success-soft px-4 py-3 text-body-sm text-status-success">
          Your password has been updated. You can now sign in with your new password.
        </div>
      )}

      {!checking && !done && !hasSession && (
        <div>
          <p role="alert" className="body-text mb-4">
            This reset link is invalid or has expired. Please request a new one.
          </p>
          <Link to="/forgot-password" className="link">
            Request a new link
          </Link>
        </div>
      )}

      {!checking && !done && hasSession && (
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && (
            <div role="alert" className="rounded-control bg-status-danger-soft px-3 py-2 text-body-sm text-status-danger">
              {error}
            </div>
          )}
          <TextInput
            label="New password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            isRequired
          />
          <TextInput
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={setConfirm}
            isRequired
          />
          <Button
            label={loading ? 'Updating…' : 'Update password'}
            type="submit"
            variant="primary"
            width="100%"
            isLoading={loading}
          />
        </form>
      )}
    </AuthLayout>
  )
}
