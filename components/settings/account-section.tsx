'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CloudUpload,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  UserPlus,
} from 'lucide-react'
import { useAppData } from '@/components/providers/app-data-provider'
import { SettingsCard } from '@/components/settings/settings-card'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'
import { clearGuestMode } from '@/lib/auth/guest'
import { createClient } from '@/lib/supabase/client'

export function SyncSection() {
  const { mode, online, syncState, pendingCount, lastSyncError, refresh } = useAppData()
  const [refreshing, setRefreshing] = useState(false)

  async function handleSync() {
    if (refreshing) return
    setRefreshing(true)
    await refresh()
    setRefreshing(false)
  }

  if (mode === 'guest') {
    return (
      <SettingsCard
        id="storage"
        icon={ShieldCheck}
        title="Storage & privacy"
        description="How your data is kept in guest mode."
      >
        <div className="flex flex-col gap-4">
          <p className="rounded-2xl bg-muted p-4 text-sm leading-relaxed text-foreground/85">
            Your items are stored only in this browser on this device. Clearing browser data removes them, and they
            won&apos;t appear on other devices. Nobody else can see them.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href="/auth/sign-up"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
            >
              <UserPlus className="size-4" aria-hidden />
              Create a free account
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:bg-muted"
            >
              Log in
            </Link>
          </div>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            Tip: you can also download a backup below and restore it after logging in.
          </p>
        </div>
      </SettingsCard>
    )
  }

  let statusText = 'Everything is synced.'
  if (syncState === 'syncing' || refreshing) statusText = 'Syncing your changes…'
  else if (!online || syncState === 'offline') statusText = 'Offline — changes are saved on this device and will sync later.'
  else if (syncState === 'error') statusText = 'The last sync did not finish. Try “Sync now”.'
  else if (pendingCount > 0) statusText = `${pendingCount} ${pendingCount === 1 ? 'change is' : 'changes are'} waiting to sync.`

  return (
    <SettingsCard
      id="storage"
      icon={ShieldCheck}
      title="Storage & privacy"
      description="Your items and photos are private to your account. Nobody else can see them."
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl bg-muted p-4">
          <p className="text-[15px] font-bold text-foreground">Cloud sync</p>
          <p role="status" aria-live="polite" className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {statusText}
          </p>
          {lastSyncError && syncState === 'error' ? (
            <p className="mt-2 break-words text-[13px] leading-relaxed text-destructive">{lastSyncError}</p>
          ) : null}
        </div>

        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleSync()}
            disabled={refreshing || syncState === 'syncing' || !online}
            className="h-11 rounded-xl border-border bg-card px-5 text-sm font-bold text-foreground hover:bg-muted"
          >
            <RefreshCw className={refreshing || syncState === 'syncing' ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
            Sync now
          </Button>
          {!online ? (
            <p className="mt-2 text-[13px] text-muted-foreground">You are offline. Syncing will be available once you reconnect.</p>
          ) : null}
        </div>
      </div>
    </SettingsCard>
  )
}

export function GuestMigrationSection() {
  const { mode, hasGuestData, importGuestData } = useAppData()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<string | null>(null)

  if (mode !== 'cloud') return null
  if (!hasGuestData && !result) return null

  async function handleImport() {
    if (pending) return
    setPending(true)
    setError(null)

    const response = await importGuestData()
    setPending(false)

    if (!response.ok) {
      setError(response.error)
      return
    }

    setResult(
      response.imported === 0 && response.skipped === 0
        ? 'No guest items were found on this device.'
        : `Moved ${response.imported} ${response.imported === 1 ? 'item' : 'items'} into your account${
            response.skipped > 0
              ? ` and skipped ${response.skipped} duplicate${response.skipped === 1 ? '' : 's'}`
              : ''
          }.`,
    )
  }

  return (
    <SettingsCard
      id="guest-data"
      icon={Smartphone}
      title="Guest items on this device"
      description="Items saved in guest mode before logging in can be moved into your account so they sync everywhere."
    >
      <div className="flex flex-col gap-3">
        {error ? <FormMessage tone="error">{error}</FormMessage> : null}
        {result ? <FormMessage tone="success">{result}</FormMessage> : null}

        {hasGuestData ? (
          <>
            <div>
              <Button
                type="button"
                onClick={() => void handleImport()}
                disabled={pending}
                className="h-11 rounded-xl px-5 text-sm font-bold"
              >
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <CloudUpload className="size-4" aria-hidden />
                )}
                {pending ? 'Moving items…' : 'Move guest items to my account'}
              </Button>
            </div>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Duplicates (same name, room and exact spot) are skipped. Guest data on this device is cleared once the
              move finishes.
            </p>
          </>
        ) : null}
      </div>
    </SettingsCard>
  )
}

export function ExitSection() {
  const { mode } = useAppData()
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function handleExit() {
    if (busy) return
    setBusy(true)
    if (mode === 'cloud') {
      try {
        await createClient().auth.signOut()
      } catch (error) {
        console.error('[v0] sign out failed', error)
      }
    }
    clearGuestMode()
    router.replace('/welcome')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="min-w-0">
        <p className="text-[15px] font-bold text-foreground">
          {mode === 'guest' ? 'Exit guest mode' : 'Log out'}
        </p>
        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
          {mode === 'guest'
            ? 'Your guest items stay on this device for when you come back.'
            : 'You will need your email and password to log back in. Your items stay safe in your account.'}
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={() => void handleExit()}
        disabled={busy}
        className="h-11 shrink-0 rounded-xl border-border bg-card px-5 text-sm font-bold text-foreground hover:bg-muted"
      >
        <LogOut className="size-4" aria-hidden />
        {busy ? 'Please wait…' : mode === 'guest' ? 'Exit guest mode' : 'Log out'}
      </Button>
    </div>
  )
}
