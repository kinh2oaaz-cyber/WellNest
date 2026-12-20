import { createClient } from '@supabase/supabase-js'

/**
 * API base URL helper.
 *
 * In development the Vite proxy forwards `/api` to the local FastAPI server,
 * so `VITE_API_ORIGIN` can stay empty. In a static deployment (GitHub Pages)
 * set `VITE_API_ORIGIN` to the Supabase Edge Function URL, e.g.
 * `https://<ref>.supabase.co/functions/v1/api`.
 */
const rawOrigin = (import.meta.env.VITE_API_ORIGIN as string | undefined) ?? ''

export const API_ORIGIN = rawOrigin.replace(/\/+$/, '')

/** Prefix an existing `/api/v1/...` path with the configured API origin. */
export const apiUrl = (path: string): string => `${API_ORIGIN}${path}`

/** Router basename for repository-based deployments ('' locally). */
export const appBasePath = import.meta.env.BASE_URL.replace(/\/$/, '')

/**
 * Supabase client for authentication only. The publishable (anon) key is
 * public by design; privileged keys must never be used in the browser.
 */
export const supabase = createClient(
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '',
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ?? '',
  { auth: { persistSession: true, autoRefreshToken: true } }
)

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

/**
 * fetch() for the WellNest API that attaches the Supabase access token.
 * Cookies are not used for API auth, so `credentials` is always omitted
 * (this also keeps cross-origin requests compatible with wildcard CORS).
 */
export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = {
    ...(options.headers as Record<string, string> | undefined),
    ...(await authHeader()),
  }
  const rest: RequestInit = { ...options, headers }
  delete rest.credentials
  return fetch(apiUrl(path), rest)
}
