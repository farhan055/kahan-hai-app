'use client'

import { useState } from 'react'
import Link from 'next/link'
import { KeyRound, Loader2, MailCheck } from 'lucide-react'
import { useAppData } from '@/components/providers/app-data-provider'
import { SettingsCard } from '@/components/settings/settings-card'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'
import {
  RESET_EMAIL_COOLDOWN_SECONDS,
  RESET_TTL_SECONDS,
  RESET_TTL_MINUTES,
} from '@/lib/auth/reset-constants'

export function PasswordSection() {
  const { mode, user } = useAppData()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  if (mode !== 'cloud' || !user) return null

  async function handleSendCode() {
    if (pending) return
    setPending(true)
    setError(null)

    try {
      const response = await fetch('/api/account/password-reset', { method: 'POST' })
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; email?: string; expiresInSeconds?: number; retryAfterSeconds?: number }
        | null

      if (response.status === 429) {
        setError('Too many attempts right now. Please wait a moment and try again.')
      } else if (response.status === 401) {
        setError('Your session ended. Log in again to reset your password.')
      } else if (!response.ok || !payload?.ok) {
        setError('Could not send the verification code right now. Please try again.')
      } else {
        const targetEmail = payload.email ?? user?.email ?? ''
        const expiresInSeconds =
          typeof payload.expiresInSeconds === 'number' ? payload.expiresInSeconds : RESET_TTL_SECONDS
        const retryAfterSeconds =
          typeof payload.retryAfterSeconds === 'number' ? payload.retryAfterSeconds : RESET_EMAIL_COOLDOWN_SECONDS
        const now = Date.now()
        try {
          window.sessionStorage.setItem(
            `kh-reset-code:${targetEmail.trim().toLowerCase()}`,
            JSON.stringify({
              expiresAt: now + expiresInSeconds * 1000,
              resendAt: now + Math.max(1, retryAfterSeconds) * 1000,
            }),
          )
        } catch {
          // sessionStorage can be unavailable in private browsing; the reset page falls back to the default timer.
        }
        setSentTo(targetEmail)
      }
    } catch {
      setError('Could not send the verification code. Check your connection and try again.')
    }

    setPending(false)
  }

  return (
    <SettingsCard
      id="password"
      icon={KeyRound}
      title="Password"
      description="Reset your password with a 6-digit verification code sent to your email."
    >
      <div className="flex flex-col gap-3">
        {error ? <FormMessage tone="error">{error}</FormMessage> : null}

        {sentTo ? (
          <>
            <FormMessage tone="success">
              {`If ${sentTo} has an account, we sent a 6-digit password reset code from our no-reply address. It expires in ${RESET_TTL_MINUTES} minutes.`}
            </FormMessage>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                href={`/auth/reset-password?email=${encodeURIComponent(sentTo)}&sent=1`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
              >
                Enter verification code
              </Link>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleSendCode()}
                disabled={pending}
                className="h-11 rounded-xl border-border bg-card px-5 text-sm font-bold text-foreground hover:bg-muted"
              >
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <MailCheck className="size-4" aria-hidden />
                )}
                {pending ? 'Sending code…' : 'Send a new code'}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div>
              <Button
                type="button"
                onClick={() => void handleSendCode()}
                disabled={pending}
                className="h-11 rounded-xl px-5 text-sm font-bold"
              >
                {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <KeyRound className="size-4" aria-hidden />}
                {pending ? 'Sending code…' : 'Reset password'}
              </Button>
            </div>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              We&apos;ll email a 6-digit verification code from our no-reply address. Enter it on the reset page, verify
              it, and then choose a new password. Your current password keeps working until you finish the reset.
            </p>
          </>
        )}
      </div>
    </SettingsCard>
  )
}
