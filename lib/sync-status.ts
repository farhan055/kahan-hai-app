import type { SyncState } from '@/components/providers/app-data-provider'

export type SyncKey = 'synced' | 'syncing' | 'pending' | 'offline' | 'failed' | 'auth'

export type SyncPresentation = {
  key: SyncKey
  title: string
  detail: string
}

/** Relative label for the last successful sync, built from strings the Urdu dictionary knows. */
export function formatSyncTime(iso: string | null, now = Date.now()): string | null {
  if (!iso) return null
  const timestamp = Date.parse(iso)
  if (!Number.isFinite(timestamp)) return null

  const diff = Math.max(0, now - timestamp)
  if (diff < 60_000) return 'Just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} hr ago`
  if (diff < 7 * 86_400_000) return `${Math.floor(diff / 86_400_000)} days ago`
  return new Date(timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function describeSync(input: {
  syncState: SyncState
  online: boolean
  pendingCount: number
  lastSyncError: string | null
  lastSyncAt: string | null
  now?: number
}): SyncPresentation {
  const { syncState, online, pendingCount, lastSyncError, lastSyncAt } = input
  const changes = `${pendingCount} ${pendingCount === 1 ? 'change' : 'changes'}`

  if (syncState === 'syncing') {
    return { key: 'syncing', title: 'Syncing…', detail: 'Saving your latest changes.' }
  }
  if (syncState === 'auth') {
    return {
      key: 'auth',
      title: 'Authentication required',
      detail: 'Your session has expired. Log in again to keep syncing.',
    }
  }
  if (!online || syncState === 'offline') {
    return {
      key: 'offline',
      title: 'Offline',
      detail:
        pendingCount > 0
          ? `${changes} will sync when you're back online.`
          : 'Changes will sync when you are back online.',
    }
  }
  if (syncState === 'error') {
    return {
      key: 'failed',
      title: 'Sync failed',
      detail: lastSyncError ?? 'Some changes could not be saved yet.',
    }
  }
  if (pendingCount > 0) {
    return {
      key: 'pending',
      title: 'Pending changes',
      detail: `${changes} ${pendingCount === 1 ? 'is' : 'are'} queued.`,
    }
  }

  const syncedAgo = formatSyncTime(lastSyncAt, input.now)
  return {
    key: 'synced',
    title: 'Synced',
    detail: syncedAgo ? `Last synced ${syncedAgo}` : 'Your cheezein are backed up to your account.',
  }
}
