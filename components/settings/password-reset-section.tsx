'use client'

import { useState } from 'react'
import { KeyRound, Loader2 } from 'lucide-react'
import { useAppData } from '@/components/providers/app-data-provider'
import { SettingsCard } from '@/components/settings/settings-card'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'

type Message = { tone: 'success' | 'error'; text: string } | null

export function PasswordResetSection() {
  const { mode, user } = useAppData()
  const accountEmail = user?.email
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<Message>(null)

  if (mode !== 'cloud' || !accountEmail) return null

  async function requestToken() {
    if (pending) return
    setPending(true)
    setMessage(null)

    try {
      const response = await fetch('/api/auth/request-password-reset', { method: 'POST' })
      const payload = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null
      if (!response.ok || !payload?.ok) {
        setMessage({ tone: 'error', text: payload?.error ?? 'Could not send a verification token. Please try again.' })
      } else {
        setMessage({
          tone: 'success',
          text: `A single-use verification token was sent to ${accountEmail}. It expires in 30 minutes.`,
        })
      }
    } catch {
      setMessage({ tone: 'error', text: 'Could not reach the server. Check your connection and try again.' })
    }

    setPending(false)
  }

  return (
    <SettingsCard
      id="password-reset"
      icon={KeyRound}
      title="Password reset"
      description="Send a one-time verification token to your sign-in email. No reset link is used."
    >
      <div className="flex flex-col gap-3">
        <p className="break-all rounded-2xl bg-muted px-4 py-3 text-sm font-semibold text-foreground">{accountEmail}</p>
        {message ? <FormMessage tone={message.tone}>{message.text}</FormMessage> : null}
        <Button
          type="button"
          onClick={() => void requestToken()}
          disabled={pending}
          className="h-11 self-start rounded-xl px-5 text-sm font-bold"
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <KeyRound className="size-4" aria-hidden />}
          {pending ? 'Sending token…' : 'Send verification token'}
        </Button>
      </div>
    </SettingsCard>
  )
}
