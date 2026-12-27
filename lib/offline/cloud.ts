import type { SupabaseClient } from '@supabase/supabase-js'
import { dataUrlToBlob } from '@/lib/images'
import type {
  CategoryRecord,
  ItemRecord,
  LocationRecord,
  ProfileRecord,
  RoomRecord,
} from '@/lib/types'
import type { OutboxEntry, ScopeDb } from '@/lib/offline/db'

const BUCKET = 'item-images'
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24
const SIGNED_URL_BATCH = 100

export type CloudSnapshot = {
  items: ItemRecord[]
  categories: CategoryRecord[]
  rooms: RoomRecord[]
  locations: LocationRecord[]
  profile: ProfileRecord
}

type ItemRow = {
  id: string
  name: string
  category_id: string | null
  room_id: string | null
  location_id: string | null
  exact_location: string | null
  notes: string | null
  image_path: string | null
  is_favourite: boolean
  created_at: string
  updated_at: string
}

type NamedRow = { id: string; name: string; created_at: string }
type LocationRow = NamedRow & { room_id: string | null }
type ProfileRow = { first_name: string | null; last_name: string | null }

export class SyncError extends Error {
  code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'SyncError'
    this.code = code
  }
}

function toSyncError(error: unknown): SyncError {
  if (error instanceof SyncError) return error
  if (error && typeof error === 'object') {
    const value = error as { message?: string; code?: string; statusCode?: string | number }
    return new SyncError(value.message ?? 'Sync failed', value.code ?? String(value.statusCode ?? ''))
  }
  return new SyncError(String(error))
}

export function isNetworkIssue(error: unknown) {
  const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error)
  return /failed to fetch|network|offline|load failed|fetch failed|econnrefused|timeout|aborted/i.test(message)
}

/** True when Supabase rejected the request because the auth session is missing or expired. */
export function isAuthIssue(error: unknown) {
  const syncError = toSyncError(error)
  if (syncError.code === 'PGRST301' || syncError.code === '401') return true
  return /jwt expired|invalid jwt|refresh token|not authenticated|auth session missing|session.*expired/i.test(
    syncError.message,
  )
}

export async function fetchCloudSnapshot(supabase: SupabaseClient, userId: string): Promise<CloudSnapshot> {
  const [itemsRes, categoriesRes, roomsRes, locationsRes, profileRes] = await Promise.all([
    supabase.from('items').select('*').order('created_at', { ascending: false }),
    supabase.from('categories').select('id, name, created_at').order('created_at', { ascending: true }),
    supabase.from('rooms').select('id, name, created_at').order('created_at', { ascending: true }),
    supabase.from('locations').select('id, name, room_id, created_at').order('created_at', { ascending: true }),
    supabase.from('profiles').select('first_name, last_name').eq('id', userId).maybeSingle(),
  ])

  const failure = [itemsRes.error, categoriesRes.error, roomsRes.error, locationsRes.error].find(Boolean)
  if (failure) throw toSyncError(failure)

  const items = ((itemsRes.data ?? []) as unknown as ItemRow[]).map<ItemRecord>((row) => ({
    id: row.id,
    name: row.name,
    categoryId: row.category_id,
    roomId: row.room_id,
    locationId: row.location_id,
    exactLocation: row.exact_location ?? '',
    notes: row.notes ?? '',
    imagePath: row.image_path,
    imageData: null,
    imageDirty: false,
    isFavourite: row.is_favourite,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }))

  const categories = ((categoriesRes.data ?? []) as unknown as NamedRow[]).map<CategoryRecord>((row) => ({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  }))

  const rooms = ((roomsRes.data ?? []) as unknown as NamedRow[]).map<RoomRecord>((row) => ({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  }))

  const locations = ((locationsRes.data ?? []) as unknown as LocationRow[]).map<LocationRecord>((row) => ({
    id: row.id,
    name: row.name,
    roomId: row.room_id,
    createdAt: row.created_at,
  }))

  const profileRow = profileRes.data as ProfileRow | null

  return {
    items,
    categories,
    rooms,
    locations,
    profile: {
      firstName: profileRow?.first_name ?? '',
      lastName: profileRow?.last_name ?? '',
    },
  }
}

function toIsoTimestamp(value: string): string {
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : new Date().toISOString()
}

// A stable, content-derived path means retrying a failed sync rewrites the same object
// instead of leaking duplicate files in the bucket.
async function imageContentHash(dataUrl: string): Promise<string> {
  try {
    const bytes = new TextEncoder().encode(dataUrl)
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(digest))
      .slice(0, 8)
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
  } catch {
    let hash = 0x811c9dc5
    for (let index = 0; index < dataUrl.length; index += 1) {
      hash ^= dataUrl.charCodeAt(index)
      hash = Math.imul(hash, 0x01000193)
    }
    return (hash >>> 0).toString(16)
  }
}

async function uploadItemImage(supabase: SupabaseClient, userId: string, itemId: string, dataUrl: string) {
  const blob = dataUrlToBlob(dataUrl)
  const hash = await imageContentHash(dataUrl)
  const path = `${userId}/${itemId}/${hash}.jpg`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: 'image/jpeg', upsert: true })
  if (error) throw toSyncError(error)
  return path
}

async function removeItemImages(supabase: SupabaseClient, paths: string[]) {
  if (paths.length === 0) return
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) console.warn('[v0] image cleanup failed:', error.message)
}

type ItemServerRow = { image_path: string | null; updated_at: string }

async function loadServerItem(supabase: SupabaseClient, id: string): Promise<ItemServerRow | null> {
  const { data, error } = await supabase.from('items').select('image_path, updated_at').eq('id', id).maybeSingle()
  if (error) throw toSyncError(error)
  return (data as ItemServerRow | null) ?? null
}

async function applyItemUpsert(supabase: SupabaseClient, userId: string, db: ScopeDb, entry: Extract<OutboxEntry, { type: 'item.upsert' }>) {
  const { item } = entry
  const existing = await loadServerItem(supabase, item.id)
  const previousImagePath = existing?.image_path ?? null

  // Last write wins by edit time: a newer cloud copy from another device is kept instead
  // of being overwritten by this older queued change.
  if (existing && Date.parse(existing.updated_at) > Date.parse(item.updatedAt)) {
    console.warn('[v0] sync conflict: kept the newer cloud item version')
    return { conflict: true }
  }

  let imagePath = item.imagePath
  if (item.imageDirty) {
    imagePath = item.imageData ? await uploadItemImage(supabase, userId, item.id, item.imageData) : null
  }

  const row = {
    id: item.id,
    user_id: userId,
    name: item.name,
    category_id: item.categoryId,
    room_id: item.roomId,
    location_id: item.locationId,
    exact_location: item.exactLocation.trim() || null,
    notes: item.notes.trim() || null,
    image_path: imagePath,
    is_favourite: item.isFavourite,
    created_at: item.createdAt,
    updated_at: toIsoTimestamp(item.updatedAt),
  }

  let { error } = await supabase.from('items').upsert(row, { onConflict: 'id' })

  // A referenced category/room/location vanished or is not owned by this user.
  // Keep the cheez itself and drop the stale links instead of losing it.
  let clearedLinks = false
  if (error && (error.code === '42501' || error.code === '23503')) {
    clearedLinks = true
    const retry = await supabase
      .from('items')
      .upsert({ ...row, category_id: null, room_id: null, location_id: null }, { onConflict: 'id' })
    error = retry.error ?? null
  }
  if (error) throw toSyncError(error)

  // The row now points at the new photo (or none), so the replaced file can be removed safely.
  if (item.imageDirty && previousImagePath && previousImagePath !== imagePath) {
    await removeItemImages(supabase, [previousImagePath])
  }

  if (item.imageDirty || clearedLinks) {
    const cached = await db.get('items', item.id)
    if (cached) {
      await db.put('items', {
        ...cached,
        imagePath,
        imageDirty: false,
        categoryId: clearedLinks ? null : cached.categoryId,
        roomId: clearedLinks ? null : cached.roomId,
        locationId: clearedLinks ? null : cached.locationId,
      })
    }
  }

  return { conflict: false }
}

type ApplyResult = { conflict?: boolean }

async function applyEntry(
  supabase: SupabaseClient,
  userId: string,
  db: ScopeDb,
  entry: OutboxEntry,
): Promise<ApplyResult | void> {
  switch (entry.type) {
    case 'item.upsert':
      return applyItemUpsert(supabase, userId, db, entry)

    case 'item.delete': {
      const existing = await loadServerItem(supabase, entry.id)
      const deletedAt = entry.deletedAt ?? new Date().toISOString()

      if (existing) {
        // Someone edited the item on another device after it was deleted here: the edit wins
        // so the user's newer work is not thrown away.
        if (Date.parse(existing.updated_at) > Date.parse(deletedAt)) {
          console.warn('[v0] sync conflict: kept the item edited after it was deleted elsewhere')
          return { conflict: true }
        }

        const { error } = await supabase.from('items').delete().eq('id', entry.id)
        if (error) throw toSyncError(error)

        const paths = Array.from(
          new Set([existing.image_path, entry.imagePath].filter((path): path is string => Boolean(path))),
        )
        await removeItemImages(supabase, paths)
      }
      return { conflict: false }
    }

    case 'category.upsert': {
      const { error } = await supabase.from('categories').upsert(
        {
          id: entry.category.id,
          user_id: userId,
          name: entry.category.name,
          created_at: entry.category.createdAt,
        },
        { onConflict: 'id' },
      )
      if (error) throw toSyncError(error)
      return
    }

    case 'category.delete': {
      const { error } = await supabase.from('categories').delete().eq('id', entry.id)
      if (error) throw toSyncError(error)
      return
    }

    case 'room.upsert': {
      const { error } = await supabase.from('rooms').upsert(
        { id: entry.room.id, user_id: userId, name: entry.room.name, created_at: entry.room.createdAt },
        { onConflict: 'id' },
      )
      if (error) throw toSyncError(error)
      return
    }

    case 'room.delete': {
      const { error } = await supabase.from('rooms').delete().eq('id', entry.id)
      if (error) throw toSyncError(error)
      return
    }

    case 'location.upsert': {
      const { error } = await supabase.from('locations').upsert(
        {
          id: entry.location.id,
          user_id: userId,
          room_id: entry.location.roomId,
          name: entry.location.name,
          created_at: entry.location.createdAt,
        },
        { onConflict: 'id' },
      )
      if (error) throw toSyncError(error)
      return
    }

    case 'location.delete': {
      const { error } = await supabase.from('locations').delete().eq('id', entry.id)
      if (error) throw toSyncError(error)
      return
    }

    case 'profile.upsert': {
      const { error } = await supabase
        .from('profiles')
        .upsert(
          { id: userId, first_name: entry.profile.firstName, last_name: entry.profile.lastName },
          { onConflict: 'id' },
        )
      if (error) throw toSyncError(error)
      return
    }
  }
}

export type DrainResult = {
  processed: number
  dropped: number
  conflicts: number
  remaining: number
  networkIssue: boolean
  authIssue: boolean
  lastError: string | null
}

/**
 * Pushes queued changes to Supabase in order. Network failures stop the run and keep the rest
 * queued; an expired session stops the run without dropping anything so it can retry after login.
 */
export async function drainOutbox(supabase: SupabaseClient, userId: string, db: ScopeDb): Promise<DrainResult> {
  const entries = await db.getAll('outbox')
  let processed = 0
  let dropped = 0
  let conflicts = 0
  let networkIssue = false
  let authIssue = false
  let lastError: string | null = null

  for (const entry of entries) {
    const key = entry.key
    if (typeof key !== 'number') continue

    try {
      const outcome = await applyEntry(supabase, userId, db, entry)
      if (outcome?.conflict) conflicts += 1
      await db.delete('outbox', key)
      processed += 1
    } catch (raw) {
      const error = toSyncError(raw)
      if (isAuthIssue(error)) {
        authIssue = true
        lastError = 'Your session has expired. Log in again to keep syncing.'
        break
      }
      if (isNetworkIssue(error)) {
        networkIssue = true
        lastError = error.message
        break
      }

      // Non-retryable (e.g. a name that already exists on the server): drop it so the
      // queue keeps moving, and surface the message in Settings.
      dropped += 1
      lastError = `${entry.type}: ${error.message}`
      console.error('[v0] sync dropped entry', entry.type, error.message)
      await db.delete('outbox', key)
    }
  }

  const remaining = await db.count('outbox')
  return { processed, dropped, conflicts, remaining, networkIssue, authIssue, lastError }
}

export async function fetchSignedUrls(supabase: SupabaseClient, paths: string[]) {
  const unique = Array.from(new Set(paths))
  const result: Record<string, string> = {}

  for (let index = 0; index < unique.length; index += SIGNED_URL_BATCH) {
    const chunk = unique.slice(index, index + SIGNED_URL_BATCH)
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(chunk, SIGNED_URL_TTL_SECONDS)
    if (error) {
      console.warn('[v0] could not sign image urls:', error.message)
      continue
    }
    for (const file of data ?? []) {
      if (file.path && file.signedUrl && !file.error) result[file.path] = file.signedUrl
    }
  }

  return result
}

/** Full-res photo download for backups when only a signed URL is available. */
export async function signedUrlToDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url)
    if (!response.ok) return null
    const blob = await response.blob()
    const { blobToDataUrl } = await import('@/lib/images')
    return await blobToDataUrl(blob)
  } catch {
    return null
  }
}
