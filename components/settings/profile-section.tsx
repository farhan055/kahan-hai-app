'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Loader2, UserRound } from 'lucide-react'
import { useAppData } from '@/components/providers/app-data-provider'
import { SettingsCard } from '@/components/settings/settings-card'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { LIMITS } from '@/lib/defaults'

export function ProfileSection() {
  const { mode, user, profile, updateProfile } = useAppData()
  const [firstName, setFirstName] = useState(profile.firstName)
  const [lastName, setLastName] = useState(profile.lastName)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const hydratedRef = useRef(false)

  useEffect(() => {
    if (hydratedRef.current) return
    if (!profile.firstName && !profile.lastName) return
    setFirstName(profile.firstName)
    setLastName(profile.lastName)
    hydratedRef.current = true
  }, [profile.firstName, profile.lastName])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    setPending(true)
    setError(null)
    setSaved(false)
    const result = await updateProfile(firstName, lastName)
    setPending(false)

    if (!result.ok) {
      setError(result.error)
      return
    }
    setSaved(true)
  }

  return (
    <SettingsCard
      id="profile"
      icon={UserRound}
      title="Profile"
      description="This name greets you on the dashboard and is saved in your backups."
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {error ? <FormMessage tone="error">{error}</FormMessage> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="settings-first-name" label="First name">
            <Input
              id="settings-first-name"
              value={firstName}
              onChange={(event) => {
                setFirstName(event.target.value)
                setSaved(false)
              }}
              autoComplete="given-name"
              maxLength={LIMITS.personName}
              placeholder="e.g. Ali"
            />
          </Field>
          <Field id="settings-last-name" label="Last name">
            <Input
              id="settings-last-name"
              value={lastName}
              onChange={(event) => {
                setLastName(event.target.value)
                setSaved(false)
              }}
              autoComplete="family-name"
              maxLength={LIMITS.personName}
              placeholder="e.g. Raza"
            />
          </Field>
        </div>

        {mode === 'cloud' && user ? (
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-bold text-foreground">Email</p>
            <p className="break-all rounded-2xl bg-muted px-4 py-3 text-[15px] text-foreground">{user.email}</p>
            <p className="text-[13px] leading-snug text-muted-foreground">
              Your login email cannot be changed here.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-secondary px-4 py-3 text-sm leading-relaxed text-foreground/85">
            You are in guest mode — your profile and items live only on this device.{' '}
            <Link href="/auth/sign-up" className="font-bold text-primary hover:underline">
              Create an account
            </Link>{' '}
            to sync them.
          </div>
        )}

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={pending} className="h-11 rounded-xl px-5 text-[15px] font-bold">
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {pending ? 'Saving…' : 'Save profile'}
          </Button>
          <p role="status" aria-live="polite" className="text-sm font-semibold text-primary">
            {saved ? 'Profile saved.' : ''}
          </p>
        </div>
      </form>
    </SettingsCard>
  )
}
