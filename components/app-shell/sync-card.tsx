'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CloudOff, LogIn, RefreshCw, ShieldCheck, TriangleAlert, UserRound } from 'lucide-react'
import { useAppData } from '@/components/providers/app-data-provider'
import { describeSync } from '@/lib/sync-status'
import { cn } from '@/lib/utils'

export function SyncCard() {
  const { mode, online, syncState, pendingCount, lastSyncError, lastSyncAt, refresh } = useAppData()
  const [retrying, setRetrying] = useState(false)

  if (mode === 'guest') {
    return (
      <div className="kh-sync-card rounded-2xl border border-primary/15 bg-secondary p-4">
        <p className="kh-sync-title flex items-center gap-2 text-sm font-bold text-foreground">
          <UserRound className="size-4 shrink-0 text-primary" aria-hidden />
          Guest mode
        </p>
        <p className="kh-sync-text mt-1 text-pretty text-[13px] leading-relaxed text-muted-foreground">
          Items stay on this device. Create an account to back them up to the cloud.
        </p>
        <Link
          href="/auth/sign-up"
          className="kh-sync-link mt-2 inline-flex text-[13px] font-bold text-primary hover:underline"
        >
          Create account
        </Link>
      </div>
    )
  }

  const status = describeSync({ syncState, online, pendingCount, lastSyncError, lastSyncAt })

  async function handleRetry() {
    if (retrying) return
    setRetrying(true)
    await refresh()
    setRetrying(false)
  }

  let icon = <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
  if (status.key === 'syncing' || status.key === 'pending') {
    icon = <RefreshCw className={cn('size-4 shrink-0 text-primary', status.key === 'syncing' && 'animate-spin')} aria-hidden />
  } else if (status.key === 'offline') {
    icon = <CloudOff className="size-4 shrink-0 text-primary" aria-hidden />
  } else if (status.key === 'failed') {
    icon = <TriangleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
  } else if (status.key === 'auth') {
    icon = <LogIn className="size-4 shrink-0 text-primary" aria-hidden />
  }

  return (
    <div
      aria-live="polite"
      className={cn(
        'kh-sync-card rounded-2xl border p-4',
        status.key === 'failed' ? 'border-destructive/25 bg-destructive/5' : 'border-border bg-card',
      )}
    >
      <p className="kh-sync-title flex items-center gap-2 text-sm font-bold text-foreground">
        {icon}
        {status.title}
      </p>
      <p className="kh-sync-text mt-1 line-clamp-3 break-words text-pretty text-[13px] leading-relaxed text-muted-foreground">
        {status.detail}
      </p>
      {pendingCount > 0 && status.key !== 'offline' && status.key !== 'pending' ? (
        <p className="kh-sync-text mt-1 text-[13px] font-semibold text-foreground/70">
          {`${pendingCount} ${pendingCount === 1 ? 'change is' : 'changes are'} waiting to sync.`}
        </p>
      ) : null}
      {status.key === 'auth' ? (
        <Link
          href="/auth/login"
          className="kh-sync-link mt-2 inline-flex text-[13px] font-bold text-primary hover:underline"
        >
          Log in again
        </Link>
      ) : null}
      {status.key === 'failed' ? (
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            onClick={() => void handleRetry()}
            disabled={retrying || !online}
            className="kh-sync-link inline-flex text-[13px] font-bold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline"
          >
            {retrying ? 'Retrying…' : 'Retry sync'}
          </button>
          <Link
            href="/settings"
            className="kh-sync-link inline-flex text-[13px] font-bold text-primary hover:underline"
          >
            Open Settings
          </Link>
        </div>
      ) : null}
    </div>
  )
}
