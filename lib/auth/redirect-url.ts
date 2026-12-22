export function authCallbackUrl(next?: string) {
  const devRedirect = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL
  const base = devRedirect || `${window.location.origin}/auth/callback`

  if (!next) return base
  return `${base}${base.includes('?') ? '&' : '?'}next=${encodeURIComponent(next)}`
}
