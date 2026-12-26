'use client'

import { useState } from 'react'
import Link from 'next/link'
import { KeyRound, Loader2, MailCheck } from 'lucide-react'
import { useAppData } from '@/components/providers/app-data-provider'
import { SettingsCard } from '@/components/settings/settings-card'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'

export function PasswordSection() {
  const { mode, user } = useAppData()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  if (mode !== 'cloud' || !user) return null

  async function handleSendToken() {
    if (pending) return
    setPending(true)
    setError(null)

    try {
      const response = await fetch('/api/account/password-reset', { method: 'POST' })
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; email?: string }
        | null

      if (response.status === 429) {
        setError('Too many attempts right now. Please wait a moment and try again.')
      } else if (response.status === 401) {
        setError('Your session ended. Log in again to reset your password.')
      } else if (!response.ok || !payload?.ok) {
        setError('Could not send the verification token right now. Please try again.')
      } else {
        setSentTo(payload.email ?? user?.email ?? '')
      }
    } catch {
      setError('Could not send the verification token. Check your connection and try again.')
    }

    setPending(false)
  }

  return (
    <SettingsCard
      id="password"
      icon={KeyRound}
      title="Password"
      description="Reset your password with a verification token sent to your email."
    >
      <div className="flex flex-col gap-3">
        {error ? <FormMessage tone="error">{error}</FormMessage> : null}

        {sentTo ? (
          <>
            <FormMessage tone="success">
              We sent a password reset verification token to <span className="font-bold">{sentTo}</span> from our support
              inbox. It expires in 30 minutes.
            </FormMessage>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                href="/auth/reset-password"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
              >
                Enter verification token
              </Link>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleSendToken()}
                disabled={pending}
                className="h-11 rounded-xl border-border bg-card px-5 text-sm font-bold text-foreground hover:bg-muted"
              >
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <MailCheck className="size-4" aria-hidden />
                )}
                {pending ? 'Sending token…' : 'Send a new token'}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div>
              <Button
                type="button"
                onClick={() => void handleSendToken()}
                disabled={pending}
                className="h-11 rounded-xl px-5 text-sm font-bold"
              >
                {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <KeyRound className="size-4" aria-hidden />}
                {pending ? 'Sending token…' : 'Reset password'}
              </Button>
            </div>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              We&apos;ll email an 8-character verification token from our support inbox. Enter it on the reset page to
              choose a new password. Your current password keeps working until you finish the reset.
            </p>
          </>
        )}
      </div>
    </SettingsCard>
  )
}
