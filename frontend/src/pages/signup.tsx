import React from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/api'

export const SignUp = () => {
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>()
  const [success, setSuccess] = React.useState(false)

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
      // Without a session, the project requires email confirmation:
      // the success message explains to check the email inbox.
    } catch {
      setError('Network error. Please try again.')
    }
  }

  return (
    <main className="min-h-[100vh] bg-background-soft flex items-center justify-center">
      <div className="bg-white rounded-xl p-8 w-full max-w-md shadow-lg text-center">
        <h2 className="font-serif text-2xl font-bold text-gray-900 mb-4">Create Account</h2>

        {error && (
          <p className="font-serif text-gray-600 text-center mb-4">
            {error}
          </p>
        )}

        {success && (
          <p className="font-serif text-green-800 mb-4">
            Account created! If email confirmation is enabled, check your inbox
            before signing in.
          </p>
        )}

        <form className="space-y-4 pt-4" onSubmit={handleSubmit}>

          <div className="space-y-2">
            <label className="font-serif text-sm text-gray-600 mb-1">
              Name
            </label>
            <input
              className="w-full rounded-lg border border-input-border focus:border-green-800 focus:outline-none focus:ring-2 focus:ring-green-100 px-3 py-2"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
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

          <div className="space-y-2">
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
            {error ? 'Fix errors' : 'Create Account'}
          </button>

          {error && (
            <p className="font-serif text-center text-gray-600 mt-2 text-sm">
              {error}
            </p>
          )}

          {success && (
            <p className="font-serif text-center text-green-800 mb-4">
              Account created successfully!
            </p>
          )}

          <p className="font-serif text-center text-gray-500 mt-4">
            Already have an account? <Link to="/signin" className="color-green-800 underline underline-offset-2 font-medium">Sign In</Link>
          </p>
        </form>
      </div>
    </main>
  )
}