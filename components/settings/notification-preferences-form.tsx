'use client'

import { useState } from 'react'
import { Bell, Loader2, Mail } from 'lucide-react'
import { SettingsCard } from '@/components/settings/settings-card'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'
import { SwitchRow } from '@/components/ui/switch'

type PreferenceValues = {
  productUpdates: boolean
  policyUpdates: boolean
  termsUpdates: boolean
}

type NotificationPreferencesFormProps = {
  email: string
  initial: PreferenceValues
  updatedAt: string | null
}

function formatSavedAt(value: string | null): string | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(date) + ' UTC'
}

export function NotificationPreferencesForm({ email, initial, updatedAt }: NotificationPreferencesFormProps) {
  const [preferences, setPreferences] = useState<PreferenceValues>(initial)
  const [saved, setSaved] = useState<PreferenceValues>(initial)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(updatedAt)

  const dirty =
    preferences.productUpdates !== saved.productUpdates ||
    preferences.policyUpdates !== saved.policyUpdates ||
    preferences.termsUpdates !== saved.termsUpdates

  function update(patch: Partial<PreferenceValues>) {
    setPreferences((current) => ({ ...current, ...patch }))
    setMessage(null)
  }

  async function handleSave() {
    if (pending || !dirty) return
    setPending(true)
    setMessage(null)

    try {
      const response = await fetch('/api/account/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preferences),
      })
      const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null

      if (!response.ok || !data?.ok) {
        setMessage({ tone: 'error', text: data?.error ?? 'Could not save your preferences. Please try again.' })
        setPending(false)
        return
      }

      setSaved(preferences)
      setLastSavedAt(new Date().toISOString())
      setMessage({ tone: 'success', text: 'Preferences saved. Future emails will follow these choices.' })
      setPending(false)
    } catch {
      setMessage({ tone: 'error', text: 'Could not reach the server. Check your connection and try again.' })
      setPending(false)
    }
  }

  return (
    <SettingsCard
      id="notifications"
      icon={Bell}
      title="Email notifications"
      description={`These choices apply to ${email || 'your account'}.`}
    >
      <div className="flex flex-col divide-y divide-border">
        <SwitchRow
          id="notify-product-updates"
          label="Product updates"
          description="New features, tips and occasional announcements about Kahan Hai?."
          checked={preferences.productUpdates}
          onCheckedChange={(checked) => update({ productUpdates: checked })}
        />
        <SwitchRow
          id="notify-policy-updates"
          label="Privacy Policy updates"
          description="When we change how guest and account information is handled."
          checked={preferences.policyUpdates}
          onCheckedChange={(checked) => update({ policyUpdates: checked })}
        />
        <SwitchRow
          id="notify-terms-updates"
          label="Terms of Service updates"
          description="When the rules for using Kahan Hai? change."
          checked={preferences.termsUpdates}
          onCheckedChange={(checked) => update({ termsUpdates: checked })}
        />
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {message ? <FormMessage tone={message.tone}>{message.text}</FormMessage> : null}

        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground">
            <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>
              Account emails you request — like welcome messages, confirmations and password resets — are always sent.
            </span>
          </p>
          <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-end">
            <Button
              type="button"
              onClick={() => void handleSave()}
              disabled={!dirty || pending}
              className="h-11 rounded-2xl px-5 font-bold"
            >
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Saving…
                </>
              ) : (
                'Save preferences'
              )}
            </Button>
            {lastSavedAt ? (
              <span className="text-xs text-muted-foreground">Last updated {formatSavedAt(lastSavedAt) ?? 'recently'}</span>
            ) : (
              <span className="text-xs text-muted-foreground">All emails are currently on by default.</span>
            )}
          </div>
        </div>
      </div>
    </SettingsCard>
  )
}
