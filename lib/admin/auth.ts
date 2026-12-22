import { createClient } from '@/lib/supabase/server'

export type AdminIdentity = {
  id: string
  email: string
}

type AuthLikeUser = {
  id: string
  email?: string | null
  email_confirmed_at?: string | null
  app_metadata?: Record<string, unknown>
}

export function isAdminUser(user: AuthLikeUser | null | undefined): boolean {
  if (!user) return false
  if (user.app_metadata?.role === 'admin') return true

  const allowlist = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)

  if (!user.email) return false
  if (!allowlist.includes(user.email.trim().toLowerCase())) return false

  return Boolean(user.email_confirmed_at)
}

export async function getCurrentUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

export async function requireAdmin(): Promise<AdminIdentity | null> {
  const user = await getCurrentUser()
  if (!user || !user.email || !isAdminUser(user)) return null
  return { id: user.id, email: user.email }
}
