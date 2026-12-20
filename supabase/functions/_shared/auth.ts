import { createClient, SupabaseClient, User } from 'npm:@supabase/supabase-js@2'

export const supabaseUrl = Deno.env.get('SUPABASE_URL')!
export const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!

/** Client that acts as the requesting user (RLS applies). */
export function userClient(authHeader: string): SupabaseClient {
  return createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/** Client with the publishable key only (public reads, e.g. Health Library). */
export function publicClient(): SupabaseClient {
  return createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export type AuthContext = { user: User; client: SupabaseClient }

/** Verify the bearer token server-side. Never trust a user id from the client. */
export async function requireUser(req: Request): Promise<AuthContext | null> {
  const header = req.headers.get('Authorization')
  if (!header?.startsWith('Bearer ')) return null
  const client = userClient(header)
  const { data, error } = await client.auth.getUser()
  if (error || !data.user) return null
  return { user: data.user, client }
}
