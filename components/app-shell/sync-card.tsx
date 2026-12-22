'use client'

import Link from 'next/link'
import { CloudOff, RefreshCw, ShieldCheck, TriangleAlert, UserRound } from 'lucide-react'
import { useAppData } from '@/components/providers/app-data-provider'
import { cn } from '@/lib/utils'

export function SyncCard() {
  const { mode, online, syncState, pendingCount, lastSyncError } = useAppData()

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

  let icon = <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
  let title = 'Everything is synced'
  let detail = 'Your cheezein are backed up to your account.'

  if (syncState === 'syncing') {
    icon = <RefreshCw className="size-4 shrink-0 animate-spin text-primary" aria-hidden />
    title = 'Syncing…'
    detail = 'Saving your latest changes.'
  } else if (!online || syncState === 'offline') {
    icon = <CloudOff className="size-4 shrink-0 text-primary" aria-hidden />
    title = 'Offline — saved on device'
    detail =
      pendingCount > 0
        ? `${pendingCount} ${pendingCount === 1 ? 'change' : 'changes'} will sync when you're back online.`
        : 'Changes will sync when you are back online.'
  } else if (syncState === 'error') {
    icon = <TriangleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
    title = 'Sync needs attention'
    detail = lastSyncError ?? 'Some changes could not be saved yet.'
  } else if (pendingCount > 0) {
    icon = <RefreshCw className="size-4 shrink-0 text-primary" aria-hidden />
    title = 'Waiting to sync'
    detail = `${pendingCount} ${pendingCount === 1 ? 'change is' : 'changes are'} queued.`
  }

  return (
    <div
      aria-live="polite"
      className={cn(
        'kh-sync-card rounded-2xl border p-4',
        syncState === 'error' ? 'border-destructive/25 bg-destructive/5' : 'border-border bg-card',
      )}
    >
      <p className="kh-sync-title flex items-center gap-2 text-sm font-bold text-foreground">
        {icon}
        {title}
      </p>
      <p className="kh-sync-text mt-1 line-clamp-3 break-words text-pretty text-[13px] leading-relaxed text-muted-foreground">
        {detail}
      </p>
      {syncState === 'error' ? (
        <Link
          href="/settings"
          className="kh-sync-link mt-2 inline-flex text-[13px] font-bold text-primary hover:underline"
        >
          Open Settings
        </Link>
      ) : null}
    </div>
  )
}
