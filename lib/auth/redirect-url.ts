import { Capacitor } from '@capacitor/core'

export const AUTH_NEXT_COOKIE = 'kh_auth_next'

export function safeNextPath(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  if (!trimmed) return null
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null
  if (trimmed.includes('\\')) return null
  if (trimmed.startsWith('/auth/')) return null
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return null
  return trimmed
}

export function authCallbackUrl() {
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
    return 'com.kahanhai.app://auth/callback'
  }

  const devRedirect = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL
  // The v0 preview proxy is only needed while running the dev server; production must always
  // return to its own origin so a leftover preview variable cannot hijack the OAuth callback.
  if (process.env.NODE_ENV !== 'production' && devRedirect) return devRedirect
  return `${window.location.origin}/auth/callback`
}
