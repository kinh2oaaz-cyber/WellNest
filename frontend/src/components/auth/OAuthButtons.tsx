import { useState } from 'react'
import { supabase } from '../../services/api'

// Providers supported by Supabase Auth. Instagram has no standalone OAuth
// provider (Meta sign-in covers it), so it is not listed here.
const PROVIDERS = [
  { id: 'google', label: 'Google', mark: 'G' },
  { id: 'facebook', label: 'Facebook', mark: 'f' },
  { id: 'twitter', label: 'Twitter / X', mark: 'X' },
] as const

type ProviderId = (typeof PROVIDERS)[number]['id']

export const OAuthButtons = ({ onError }: { onError: (message: string) => void }) => {
  const [pending, setPending] = useState<ProviderId | null>(null)

  const signIn = async (provider: ProviderId) => {
    setPending(provider)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}dashboard` },
      })
      if (error) {
        onError(
          error.message.includes('not enabled') || error.message.includes('provider')
            ? `Sign in with ${provider} is not available yet.`
            : error.message
        )
        setPending(null)
      }
      // On success the browser is redirected to the provider.
    } catch {
      onError('Network error. Please try again.')
      setPending(null)
    }
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {PROVIDERS.map((provider) => (
          <button
            key={provider.id}
            type="button"
            onClick={() => signIn(provider.id)}
            disabled={pending !== null}
            className="btn btn-secondary"
            aria-label={`Continue with ${provider.label}`}
          >
            <span
              aria-hidden="true"
              className="flex h-5 w-5 items-center justify-center rounded-full bg-soft-mint text-caption font-bold text-primary-green"
            >
              {provider.mark}
            </span>
            <span className="hidden sm:inline">{provider.label}</span>
          </button>
        ))}
      </div>

      <div className="my-5 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-soft-border" />
        <span className="text-caption text-secondary-text">or continue with email</span>
        <span className="h-px flex-1 bg-soft-border" />
      </div>
    </div>
  )
}
