'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, Loader2 } from 'lucide-react'
import { clearGuestMode } from '@/lib/auth/guest'
import { AUTH_NEXT_COOKIE, authCallbackUrl, safeNextPath } from '@/lib/auth/redirect-url'
import { createClient } from '@/lib/supabase/client'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="size-[18px] shrink-0 sm:size-5">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

function describeGoogleStartError(error: { message?: string; status?: number } | null): string {
  const message = (error?.message ?? '').toLowerCase()
  if (error?.status === 429 || message.includes('rate limit') || message.includes('too many')) {
    return 'Too many attempts right now. Please wait a moment and try again.'
  }
  if (message.includes('not enabled') || message.includes('unsupported provider') || message.includes('provider')) {
    return 'Google sign-in is not available right now. Please use email and password instead.'
  }
  return 'Could not start Google sign-in. Please try again.'
}

type GoogleButtonProps = {
  enabled: boolean
  nextPath?: string
  context?: 'login' | 'signup'
}

export function GoogleButton({ enabled, nextPath, context = 'login' }: GoogleButtonProps) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!enabled) {
    return (
      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          disabled
          aria-describedby="google-coming-soon"
          className="flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-border bg-card px-3 text-[13.5px] font-bold text-foreground opacity-70 shadow-soft sm:gap-3 sm:px-4 sm:text-[15px]"
        >
          <GoogleIcon />
          <span>Continue with Google</span>
          <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary sm:px-2 sm:text-[11px]">
            Coming soon
          </span>
        </button>
        <p id="google-coming-soon" className="text-center text-xs leading-snug text-muted-foreground">
          Google sign-in is coming soon. Use email and password for now.
        </p>
      </div>
    )
  }

  async function handleGoogle() {
    if (pending) return

    setPending(true)
    setError(null)

    try {
      const safeNext = safeNextPath(nextPath)
      if (safeNext) {
        const secure = window.location.protocol === 'https:' ? '; Secure' : ''
        document.cookie = `${AUTH_NEXT_COOKIE}=${encodeURIComponent(safeNext)}; path=/; max-age=600; samesite=lax${secure}`
      }

      const supabase = createClient()
      const { error: startError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: authCallbackUrl(),
          queryParams: { prompt: 'select_account' },
        },
      })

      if (startError) {
        console.error('[v0] Google OAuth start failed', startError.message)
        setError(describeGoogleStartError(startError))
        setPending(false)
        return
      }

      clearGuestMode()
    } catch (startError) {
      console.error('[v0] Google OAuth start threw', startError)
      setError('Could not start Google sign-in. Check your connection and try again.')
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={handleGoogle}
        disabled={pending}
        aria-describedby={error ? 'google-signin-error' : undefined}
        className="flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-border bg-card px-3 text-[13.5px] font-bold text-foreground shadow-soft transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-wait disabled:opacity-70 sm:gap-3 sm:px-4 sm:text-[15px]"
      >
        {pending ? <Loader2 className="size-[18px] shrink-0 animate-spin sm:size-5" aria-hidden /> : <GoogleIcon />}
        <span>{pending ? 'Connecting to Google…' : 'Continue with Google'}</span>
      </button>
      {error ? (
        <p
          id="google-signin-error"
          role="alert"
          className="flex items-start justify-center gap-1.5 text-center text-xs leading-snug text-destructive"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}
      {context === 'signup' ? (
        <p className="text-center text-xs leading-snug text-muted-foreground">
          By continuing with Google, you agree to our{' '}
          <Link href="/terms-of-service" target="_blank" rel="noopener noreferrer" className="font-bold text-primary hover:underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-bold text-primary hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      ) : null}
    </div>
  )
}

export function AuthDivider() {
  return (
    <div className="flex items-center gap-3" aria-hidden>
      <span className="h-px flex-1 bg-border" />
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">or</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}
