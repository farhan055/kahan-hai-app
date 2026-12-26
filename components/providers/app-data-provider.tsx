'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { BackupError, buildBackupFile, parseBackupFile } from '@/lib/backup'
import {
  DEFAULT_CATEGORY_NAMES,
  DEFAULT_LOCATION_NAMES,
  DEFAULT_ROOM_NAMES,
  LIMITS,
} from '@/lib/defaults'
import { newId } from '@/lib/id'
import { normalizeName, sortItems } from '@/lib/items'
import {
  drainOutbox,
  fetchCloudSnapshot,
  fetchSignedUrls,
  isAuthIssue,
  isNetworkIssue,
  signedUrlToDataUrl,
} from '@/lib/offline/cloud'
import {
  clearAllData,
  enqueue,
  getMeta,
  openScopeDb,
  setMeta,
  writeSnapshot,
  type OutboxDraft,
  type ScopeDb,
} from '@/lib/offline/db'
import { DEFAULT_PREFERENCES, readPreferences, writePreferences } from '@/lib/preferences'
import { createClient } from '@/lib/supabase/client'
import type {
  AppPreferences,
  BackupFile,
  CategoryRecord,
  ItemInput,
  ItemRecord,
  LocationRecord,
  ProfileRecord,
  RoomRecord,
} from '@/lib/types'

const GUEST_SCOPE = 'guest'
const EMPTY_PROFILE: ProfileRecord = { firstName: '', lastName: '' }
const AUTH_ERROR_MESSAGE = 'Your session has expired. Log in again to keep syncing.'

export type AuthMode = 'cloud' | 'guest'
export type SyncState = 'idle' | 'syncing' | 'offline' | 'error' | 'auth'
export type AuthUser = { id: string; email: string; firstName?: string; lastName?: string }

export type AddItemResult = { ok: true; id: string } | { ok: false; error: string }
type ActionResult = { ok: true } | { ok: false; error: string }
export type NamedResult = { ok: true; id: string; existed?: boolean } | { ok: false; error: string }
export type ImportResult = { ok: true; imported: number; skipped: number } | { ok: false; error: string }
export type ExportResult = { ok: true; backup: BackupFile; filename: string } | { ok: false; error: string }
export type RestoreResult =
  | { ok: true; imported: number; skipped: number; categoriesAdded: number; roomsAdded: number; locationsAdded: number }
  | { ok: false; error: string }

type AppDataValue = {
  mode: AuthMode
  user: AuthUser | null
  status: 'loading' | 'ready'
  items: ItemRecord[]
  categories: CategoryRecord[]
  rooms: RoomRecord[]
  locations: LocationRecord[]
  profile: ProfileRecord
  syncState: SyncState
  online: boolean
  pendingCount: number
  lastSyncError: string | null
  lastSyncAt: string | null
  preferences: AppPreferences
  hasGuestData: boolean
  imageCacheVersion: number
  getImageUrl: (item: ItemRecord) => string | undefined
  refresh: () => Promise<void>
  addItem: (input: ItemInput, options?: { isFavourite?: boolean; createdAt?: string }) => Promise<AddItemResult>
  updateItem: (id: string, input: ItemInput) => Promise<ActionResult>
  deleteItem: (id: string) => Promise<ActionResult>
  toggleFavourite: (id: string) => Promise<ActionResult>
  addCategory: (name: string) => Promise<NamedResult>
  deleteCategory: (id: string) => Promise<ActionResult>
  addRoom: (name: string) => Promise<NamedResult>
  deleteRoom: (id: string) => Promise<ActionResult>
  addLocation: (name: string, roomId: string | null) => Promise<NamedResult>
  deleteLocation: (id: string) => Promise<ActionResult>
  updateProfile: (firstName: string, lastName: string) => Promise<ActionResult>
  updatePreferences: (patch: Partial<AppPreferences>) => void
  importGuestData: () => Promise<ImportResult>
  exportBackup: () => Promise<ExportResult>
  restoreBackup: (fileText: string) => Promise<RestoreResult>
}

const AppDataContext = createContext<AppDataValue | null>(null)

export function useAppData() {
  const value = useContext(AppDataContext)
  if (!value) throw new Error('useAppData must be used inside AppDataProvider')
  return value
}

function validateName(value: string, label: string, max: number) {
  if (!value) return `${label} name is required.`
  if (value.length > max) return `${label} name must be ${max} characters or fewer.`
  return null
}

function byCreatedAt<T extends { createdAt: string }>(list: T[]) {
  return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

function fingerprintFromNames(name: string, room: string | null, exactLocation: string) {
  return [normalizeName(name), normalizeName(room ?? ''), normalizeName(exactLocation)].join('|')
}

function cloudFingerprint(item: ItemRecord, roomNameById: Map<string, string>) {
  const room = item.roomId ? (roomNameById.get(item.roomId) ?? '') : ''
  return fingerprintFromNames(item.name, room || null, item.exactLocation)
}

async function countGuestItems() {
  try {
    const guestDb = await openScopeDb(GUEST_SCOPE)
    return await guestDb.count('items')
  } catch {
    return 0
  }
}

async function seedGuestDefaults(db: ScopeDb) {
  const base = Date.now()
  const stamp = (offset: number) => new Date(base + offset).toISOString()
  const categories = DEFAULT_CATEGORY_NAMES.map<CategoryRecord>((name, index) => ({
    id: newId(),
    name,
    createdAt: stamp(index),
  }))
  const rooms = DEFAULT_ROOM_NAMES.map<RoomRecord>((name, index) => ({
    id: newId(),
    name,
    createdAt: stamp(index),
  }))
  const locations = DEFAULT_LOCATION_NAMES.map<LocationRecord>((name, index) => ({
    id: newId(),
    name,
    roomId: null,
    createdAt: stamp(index),
  }))

  const tx = db.transaction(['categories', 'rooms', 'locations'], 'readwrite')
  categories.forEach((category) => void tx.objectStore('categories').put(category))
  rooms.forEach((room) => void tx.objectStore('rooms').put(room))
  locations.forEach((location) => void tx.objectStore('locations').put(location))
  await tx.done

  return { categories, rooms, locations }
}

export function AppDataProvider({
  mode,
  user,
  children,
}: {
  mode: AuthMode
  user: AuthUser | null
  children: ReactNode
}) {
  const scope = mode === 'guest' ? GUEST_SCOPE : `user-${user?.id ?? 'unknown'}`

  const [status, setStatus] = useState<'loading' | 'ready'>('loading')
  const [items, setItems] = useState<ItemRecord[]>([])
  const [categories, setCategories] = useState<CategoryRecord[]>([])
  const [rooms, setRooms] = useState<RoomRecord[]>([])
  const [locations, setLocations] = useState<LocationRecord[]>([])
  const [profile, setProfile] = useState<ProfileRecord>(EMPTY_PROFILE)
  // Cloud accounts start as "syncing" so the UI never claims "Synced" before the first sync finishes.
  const [syncState, setSyncState] = useState<SyncState>(mode === 'cloud' ? 'syncing' : 'idle')
  const [online, setOnline] = useState(true)
  const [pendingCount, setPendingCount] = useState(0)
  const [lastSyncError, setLastSyncError] = useState<string | null>(null)
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null)
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_PREFERENCES)
  const [hasGuestData, setHasGuestData] = useState(false)
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})
  const [imageCacheVersion, setImageCacheVersion] = useState(0)

  const dbRef = useRef<ScopeDb | null>(null)
  const itemsRef = useRef<ItemRecord[]>([])
  const categoriesRef = useRef<CategoryRecord[]>([])
  const roomsRef = useRef<RoomRecord[]>([])
  const locationsRef = useRef<LocationRecord[]>([])
  const profileRef = useRef<ProfileRecord>(EMPTY_PROFILE)
  const signedRef = useRef<Record<string, string>>({})
  const pendingRef = useRef(0)
  const syncingRef = useRef(false)
  const rerunRef = useRef(false)
  const bulkRef = useRef(0)
  const authFailedRef = useRef(false)
  const retryTimerRef = useRef<number | null>(null)
  const retryAttemptRef = useRef(0)
  // Background retries keep the current status on screen instead of flashing "Syncing…".
  const quietRetryRef = useRef(false)
  const syncRef = useRef<() => Promise<void>>(async () => {})

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
  }, [])

  // Temporary failures retry with capped exponential backoff; manual syncs and the online
  // event reset the sequence.
  const scheduleRetry = useCallback(() => {
    if (mode !== 'cloud' || authFailedRef.current) return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return
    if (retryTimerRef.current !== null) return

    const delay = Math.min(60_000, 4_000 * 2 ** Math.min(retryAttemptRef.current, 4))
    retryAttemptRef.current += 1
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null
      quietRetryRef.current = true
      void syncRef.current()
    }, delay)
  }, [mode])

  useEffect(() => {
    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current)
        retryTimerRef.current = null
      }
    }
  }, [])

  const setItemsBoth = useCallback((next: ItemRecord[]) => {
    itemsRef.current = next
    setItems(next)
  }, [])

  const setCategoriesBoth = useCallback((next: CategoryRecord[]) => {
    categoriesRef.current = next
    setCategories(next)
  }, [])

  const setRoomsBoth = useCallback((next: RoomRecord[]) => {
    roomsRef.current = next
    setRooms(next)
  }, [])

  const setLocationsBoth = useCallback((next: LocationRecord[]) => {
    locationsRef.current = next
    setLocations(next)
  }, [])

  const mergeSignedUrls = useCallback((urls: Record<string, string>) => {
    if (Object.keys(urls).length === 0) return
    signedRef.current = { ...signedRef.current, ...urls }
    setSignedUrls((prev) => ({ ...prev, ...urls }))
  }, [])

  const signMissingImages = useCallback(
    async (list: ItemRecord[]) => {
      if (mode !== 'cloud') return

      const missing = Array.from(
        new Set(
          list
            .filter((item) => item.imagePath && !item.imageData && !signedRef.current[item.imagePath])
            .map((item) => item.imagePath as string),
        ),
      )
      if (missing.length === 0) return

      try {
        mergeSignedUrls(await fetchSignedUrls(createClient(), missing))
        setImageCacheVersion((version) => version + 1)
      } catch (error) {
        console.warn('[v0] signed url fetch failed', error)
      }
    },
    [mode, mergeSignedUrls],
  )

  const syncNow = useCallback(async () => {
    if (mode !== 'cloud' || !user) return
    const db = dbRef.current
    if (!db) return
    if (syncingRef.current) {
      rerunRef.current = true
      return
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSyncState('offline')
      return
    }

    syncingRef.current = true
    const isBackgroundRetry = quietRetryRef.current
    quietRetryRef.current = false
    if (!isBackgroundRetry) setSyncState('syncing')
    const supabase = createClient()

    const stopForAuth = (message: string | null) => {
      authFailedRef.current = true
      clearRetryTimer()
      setLastSyncError(AUTH_ERROR_MESSAGE)
      setSyncState('auth')
      return message
    }

    try {
      const drainSnapshot = await drainOutbox(supabase, user.id, db)
      setLastSyncError(drainSnapshot.lastError)

      if (drainSnapshot.authIssue) {
        stopForAuth(drainSnapshot.lastError)
        pendingRef.current = drainSnapshot.remaining
        setPendingCount(drainSnapshot.remaining)
        return
      }

      if (drainSnapshot.networkIssue) {
        pendingRef.current = drainSnapshot.remaining
        setPendingCount(drainSnapshot.remaining)
        setSyncState('offline')
        scheduleRetry()
        return
      }

      // Keep draining while the user keeps making changes during this sync,
      // then pull the server snapshot only once the queue is empty.
      let remaining = drainSnapshot.remaining
      for (let round = 0; remaining > 0 && round < 4; round += 1) {
        const next = await drainOutbox(supabase, user.id, db)
        if (next.lastError) setLastSyncError(next.lastError)
        if (next.authIssue) {
          stopForAuth(next.lastError)
          pendingRef.current = next.remaining
          setPendingCount(next.remaining)
          return
        }
        if (next.networkIssue) {
          pendingRef.current = next.remaining
          setPendingCount(next.remaining)
          setSyncState('offline')
          scheduleRetry()
          return
        }
        remaining = next.remaining
      }

      if (remaining > 0) {
        pendingRef.current = remaining
        setPendingCount(remaining)
        rerunRef.current = true
        return
      }

      const snapshot = await fetchCloudSnapshot(supabase, user.id)

      // A change queued while the snapshot was in flight must not be overwritten.
      const queuedNow = await db.count('outbox')
      if (queuedNow > 0) {
        pendingRef.current = queuedNow
        setPendingCount(queuedNow)
        rerunRef.current = true
        return
      }

      const cached = await db.getAll('items')
      const cachedById = new Map(cached.map((item) => [item.id, item]))
      const mergedItems = snapshot.items.map((item) => ({
        ...item,
        imageData: cachedById.get(item.id)?.imageData ?? null,
      }))

      await writeSnapshot(db, {
        items: mergedItems,
        categories: snapshot.categories,
        rooms: snapshot.rooms,
        locations: snapshot.locations,
      })
      await setMeta(db, 'profile', snapshot.profile)
      // Recorded only after every queued write and the confirming cloud read both succeeded.
      const syncedAt = new Date().toISOString()
      await setMeta(db, 'lastSyncAt', syncedAt)

      setItemsBoth(sortItems(mergedItems))
      setCategoriesBoth(snapshot.categories)
      setRoomsBoth(snapshot.rooms)
      setLocationsBoth(snapshot.locations)
      profileRef.current = snapshot.profile
      setProfile(snapshot.profile)
      pendingRef.current = 0
      setPendingCount(0)
      setStatus('ready')
      setLastSyncError(null)
      setLastSyncAt(syncedAt)
      setSyncState('idle')
      authFailedRef.current = false
      retryAttemptRef.current = 0
      clearRetryTimer()
      void signMissingImages(mergedItems)
    } catch (error) {
      console.error('[v0] sync failed', error)

      if (isAuthIssue(error)) {
        stopForAuth(error instanceof Error ? error.message : null)
      } else {
        setLastSyncError(error instanceof Error ? error.message : String(error))
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false
        setSyncState(offline || isNetworkIssue(error) ? 'offline' : 'error')
        scheduleRetry()
      }

      try {
        const remaining = await db.count('outbox')
        pendingRef.current = remaining
        setPendingCount(remaining)
      } catch {
        // Queue size is only informational.
      }
    } finally {
      syncingRef.current = false
      if (rerunRef.current) {
        rerunRef.current = false
        window.setTimeout(() => {
          void syncRef.current()
        }, 60)
      }
    }
  }, [
    mode,
    user,
    setCategoriesBoth,
    setItemsBoth,
    setLocationsBoth,
    setRoomsBoth,
    signMissingImages,
    scheduleRetry,
    clearRetryTimer,
  ])

  useEffect(() => {
    syncRef.current = syncNow
  }, [syncNow])

  useEffect(() => {
    let cancelled = false

    async function init() {
      setStatus('loading')

      let db: ScopeDb
      try {
        db = await openScopeDb(scope)
      } catch (error) {
        console.error('[v0] could not open local database', error)
        if (!cancelled) {
          setStatus('ready')
          if (mode === 'cloud') {
            setLastSyncError(error instanceof Error ? error.message : 'Local storage is unavailable on this device.')
            setSyncState('error')
          }
        }
        return
      }
      dbRef.current = db

      const [cachedItems, cachedCategories, cachedRooms, cachedLocations, cachedProfile, cachedLastSyncAt] =
        await Promise.all([
          db.getAll('items'),
          db.getAll('categories'),
          db.getAll('rooms'),
          db.getAll('locations'),
          getMeta<ProfileRecord>(db, 'profile', EMPTY_PROFILE),
          getMeta<string | null>(db, 'lastSyncAt', null),
        ])
      if (cancelled) return

      if (cachedLastSyncAt) setLastSyncAt(cachedLastSyncAt)

      if (mode === 'guest') {
        if (cachedCategories.length === 0 && cachedRooms.length === 0 && cachedLocations.length === 0) {
          const seeded = await seedGuestDefaults(db)
          if (cancelled) return
          setCategoriesBoth(seeded.categories)
          setRoomsBoth(seeded.rooms)
          setLocationsBoth(seeded.locations)
        } else {
          setCategoriesBoth(byCreatedAt(cachedCategories))
          setRoomsBoth(byCreatedAt(cachedRooms))
          setLocationsBoth(byCreatedAt(cachedLocations))
        }
        setItemsBoth(sortItems(cachedItems))
        profileRef.current = cachedProfile
        setProfile(cachedProfile)
        setStatus('ready')
        return
      }

      if (cachedCategories.length > 0 || cachedItems.length > 0) {
        setCategoriesBoth(byCreatedAt(cachedCategories))
        setRoomsBoth(byCreatedAt(cachedRooms))
        setLocationsBoth(byCreatedAt(cachedLocations))
        setItemsBoth(sortItems(cachedItems))
        profileRef.current = cachedProfile
        setProfile(cachedProfile)
        setStatus('ready')
        void signMissingImages(cachedItems)
      }

      const guestCount = await countGuestItems()
      if (!cancelled) setHasGuestData(guestCount > 0)

      void syncRef.current()
    }

    void init()

    return () => {
      cancelled = true
    }
  }, [scope, mode, setCategoriesBoth, setItemsBoth, setLocationsBoth, setRoomsBoth, signMissingImages])

  useEffect(() => {
    setPreferences(readPreferences())
  }, [])

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine)
    updateOnline()

    const handleOnline = () => {
      setOnline(true)
      if (mode !== 'cloud' || !dbRef.current) return
      // A fresh connection starts a clean retry sequence.
      clearRetryTimer()
      retryAttemptRef.current = 0
      authFailedRef.current = false
      void syncRef.current()
    }
    const handleOffline = () => {
      setOnline(false)
      if (mode !== 'cloud') return
      clearRetryTimer()
      setSyncState('offline')
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && mode === 'cloud' && pendingRef.current > 0 && navigator.onLine) {
        void syncRef.current()
      }
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [mode, clearRetryTimer])

  const persistAndQueue = useCallback(
    async (db: ScopeDb, draft: OutboxDraft) => {
      if (mode !== 'cloud') return
      await enqueue(db, draft)
      pendingRef.current += 1
      setPendingCount(pendingRef.current)
      if (bulkRef.current > 0) return
      if (authFailedRef.current) {
        // Keep queueing locally; the queue drains once the user logs in again.
        setSyncState('auth')
        return
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSyncState('offline')
        return
      }
      void syncRef.current()
    },
    [mode],
  )

  const withBulk = useCallback(
    async <T,>(work: () => Promise<T>): Promise<T> => {
      bulkRef.current += 1
      try {
        return await work()
      } finally {
        bulkRef.current -= 1
        if (bulkRef.current === 0 && mode === 'cloud') {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            setSyncState('offline')
          } else {
            void syncRef.current()
          }
        }
      }
    },
    [mode],
  )

  const refresh = useCallback(async () => {
    const db = dbRef.current
    if (!db) return

    if (mode === 'cloud') {
      await syncRef.current()
      return
    }

    const [cachedItems, cachedCategories, cachedRooms, cachedLocations, cachedProfile] = await Promise.all([
      db.getAll('items'),
      db.getAll('categories'),
      db.getAll('rooms'),
      db.getAll('locations'),
      getMeta<ProfileRecord>(db, 'profile', EMPTY_PROFILE),
    ])
    setItemsBoth(sortItems(cachedItems))
    setCategoriesBoth(byCreatedAt(cachedCategories))
    setRoomsBoth(byCreatedAt(cachedRooms))
    setLocationsBoth(byCreatedAt(cachedLocations))
    profileRef.current = cachedProfile
    setProfile(cachedProfile)
  }, [mode, setCategoriesBoth, setItemsBoth, setLocationsBoth, setRoomsBoth])

  const addItem = useCallback(
    async (input: ItemInput, options?: { isFavourite?: boolean; createdAt?: string }): Promise<AddItemResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

      const name = input.name.trim().replace(/\s+/g, ' ')
      const nameError = validateName(name, 'Item', LIMITS.itemName)
      if (nameError) return { ok: false, error: nameError }

      const exactLocation = input.exactLocation.trim()
      const notes = input.notes.trim()
      if (exactLocation.length > LIMITS.exactLocation) {
        return { ok: false, error: `Exact location must be ${LIMITS.exactLocation} characters or fewer.` }
      }
      if (notes.length > LIMITS.notes) {
        return { ok: false, error: `Notes must be ${LIMITS.notes} characters or fewer.` }
      }

      const categoryId =
        input.categoryId && categoriesRef.current.some((category) => category.id === input.categoryId)
          ? input.categoryId
          : null
      const roomId = input.roomId && roomsRef.current.some((room) => room.id === input.roomId) ? input.roomId : null
      const locationId =
        input.locationId && locationsRef.current.some((location) => location.id === input.locationId)
          ? input.locationId
          : null

      const now = new Date().toISOString()
      const item: ItemRecord = {
        id: newId(),
        name,
        categoryId,
        roomId,
        locationId,
        exactLocation,
        notes,
        imagePath: null,
        imageData: input.imageData,
        imageDirty: Boolean(input.imageData),
        isFavourite: options?.isFavourite ?? false,
        createdAt: options?.createdAt ?? now,
        updatedAt: now,
      }

      await db.put('items', item)
      setItemsBoth(sortItems([item, ...itemsRef.current]))
      await persistAndQueue(db, { type: 'item.upsert', item })
      return { ok: true, id: item.id }
    },
    [persistAndQueue, setItemsBoth],
  )

  const updateItem = useCallback(
    async (id: string, input: ItemInput): Promise<ActionResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

      const existing = itemsRef.current.find((item) => item.id === id)
      if (!existing) return { ok: false, error: 'This item no longer exists.' }

      const name = input.name.trim().replace(/\s+/g, ' ')
      const nameError = validateName(name, 'Item', LIMITS.itemName)
      if (nameError) return { ok: false, error: nameError }

      const exactLocation = input.exactLocation.trim()
      const notes = input.notes.trim()
      if (exactLocation.length > LIMITS.exactLocation) {
        return { ok: false, error: `Exact location must be ${LIMITS.exactLocation} characters or fewer.` }
      }
      if (notes.length > LIMITS.notes) {
        return { ok: false, error: `Notes must be ${LIMITS.notes} characters or fewer.` }
      }

      const categoryId =
        input.categoryId && categoriesRef.current.some((category) => category.id === input.categoryId)
          ? input.categoryId
          : null
      const roomId = input.roomId && roomsRef.current.some((room) => room.id === input.roomId) ? input.roomId : null
      const locationId =
        input.locationId && locationsRef.current.some((location) => location.id === input.locationId)
          ? input.locationId
          : null

      const imageCleared = Boolean(input.imageCleared)
      const imageChanged = input.imageData !== existing.imageData || imageCleared
      const imageRemoved = imageCleared || (imageChanged && !input.imageData)

      const updated: ItemRecord = {
        ...existing,
        name,
        categoryId,
        roomId,
        locationId,
        exactLocation,
        notes,
        imageData: input.imageData,
        imageDirty: imageChanged ? true : existing.imageDirty,
        imagePath: imageRemoved ? null : existing.imagePath,
        updatedAt: new Date().toISOString(),
      }

      await db.put('items', updated)
      setItemsBoth(itemsRef.current.map((item) => (item.id === id ? updated : item)))
      setImageCacheVersion((version) => version + 1)
      await persistAndQueue(db, { type: 'item.upsert', item: updated })
      return { ok: true }
    },
    [persistAndQueue, setItemsBoth],
  )

  const deleteItem = useCallback(
    async (id: string): Promise<ActionResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

      const existing = itemsRef.current.find((item) => item.id === id)
      if (!existing) return { ok: false, error: 'This item was already removed.' }

      await db.delete('items', id)
      setItemsBoth(itemsRef.current.filter((item) => item.id !== id))
      await persistAndQueue(db, {
        type: 'item.delete',
        id,
        imagePath: existing.imagePath,
        deletedAt: new Date().toISOString(),
      })
      return { ok: true }
    },
    [persistAndQueue, setItemsBoth],
  )

  const toggleFavourite = useCallback(
    async (id: string): Promise<ActionResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

      const existing = itemsRef.current.find((item) => item.id === id)
      if (!existing) return { ok: false, error: 'This item no longer exists.' }

      const updated: ItemRecord = {
        ...existing,
        isFavourite: !existing.isFavourite,
        updatedAt: new Date().toISOString(),
      }

      await db.put('items', updated)
      setItemsBoth(itemsRef.current.map((item) => (item.id === id ? updated : item)))
      await persistAndQueue(db, { type: 'item.upsert', item: updated })
      return { ok: true }
    },
    [persistAndQueue, setItemsBoth],
  )

  const addCategory = useCallback(
    async (rawName: string): Promise<NamedResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

      const name = rawName.trim().replace(/\s+/g, ' ')
      const nameError = validateName(name, 'Category', LIMITS.categoryName)
      if (nameError) return { ok: false, error: nameError }

      const existing = categoriesRef.current.find((category) => normalizeName(category.name) === normalizeName(name))
      if (existing) return { ok: true, id: existing.id, existed: true }

      const category: CategoryRecord = { id: newId(), name, createdAt: new Date().toISOString() }
      await db.put('categories', category)
      setCategoriesBoth([...categoriesRef.current, category])
      await persistAndQueue(db, { type: 'category.upsert', category })
      return { ok: true, id: category.id }
    },
    [persistAndQueue, setCategoriesBoth],
  )

  const deleteCategory = useCallback(
    async (id: string): Promise<ActionResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }
      if (!categoriesRef.current.some((category) => category.id === id)) {
        return { ok: false, error: 'Category not found.' }
      }

      const now = new Date().toISOString()
      const affected = new Map<string, ItemRecord>()
      const nextItems = itemsRef.current.map((item) => {
        if (item.categoryId !== id) return item
        const updated = { ...item, categoryId: null, updatedAt: now }
        affected.set(updated.id, updated)
        return updated
      })

      const tx = db.transaction(['categories', 'items'], 'readwrite')
      tx.objectStore('categories').delete(id)
      affected.forEach((item) => void tx.objectStore('items').put(item))
      await tx.done

      setCategoriesBoth(categoriesRef.current.filter((category) => category.id !== id))
      if (affected.size > 0) setItemsBoth(nextItems)
      await persistAndQueue(db, { type: 'category.delete', id })
      return { ok: true }
    },
    [persistAndQueue, setCategoriesBoth, setItemsBoth],
  )

  const addRoom = useCallback(
    async (rawName: string): Promise<NamedResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

      const name = rawName.trim().replace(/\s+/g, ' ')
      const nameError = validateName(name, 'Room', LIMITS.roomName)
      if (nameError) return { ok: false, error: nameError }

      const existing = roomsRef.current.find((room) => normalizeName(room.name) === normalizeName(name))
      if (existing) return { ok: true, id: existing.id, existed: true }

      const room: RoomRecord = { id: newId(), name, createdAt: new Date().toISOString() }
      await db.put('rooms', room)
      setRoomsBoth([...roomsRef.current, room])
      await persistAndQueue(db, { type: 'room.upsert', room })
      return { ok: true, id: room.id }
    },
    [persistAndQueue, setRoomsBoth],
  )

  const deleteRoom = useCallback(
    async (id: string): Promise<ActionResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }
      if (!roomsRef.current.some((room) => room.id === id)) {
        return { ok: false, error: 'Room not found.' }
      }

      const now = new Date().toISOString()
      const affectedItems = new Map<string, ItemRecord>()
      const nextItems = itemsRef.current.map((item) => {
        if (item.roomId !== id) return item
        const updated = { ...item, roomId: null, updatedAt: now }
        affectedItems.set(updated.id, updated)
        return updated
      })
      const affectedLocations = new Map<string, LocationRecord>()
      const nextLocations = locationsRef.current.map((location) => {
        if (location.roomId !== id) return location
        const updated = { ...location, roomId: null }
        affectedLocations.set(updated.id, updated)
        return updated
      })

      const tx = db.transaction(['rooms', 'items', 'locations'], 'readwrite')
      tx.objectStore('rooms').delete(id)
      affectedItems.forEach((item) => void tx.objectStore('items').put(item))
      affectedLocations.forEach((location) => void tx.objectStore('locations').put(location))
      await tx.done

      setRoomsBoth(roomsRef.current.filter((room) => room.id !== id))
      if (affectedItems.size > 0) setItemsBoth(nextItems)
      if (affectedLocations.size > 0) setLocationsBoth(nextLocations)
      await persistAndQueue(db, { type: 'room.delete', id })
      return { ok: true }
    },
    [persistAndQueue, setItemsBoth, setLocationsBoth, setRoomsBoth],
  )

  const addLocation = useCallback(
    async (rawName: string, roomId: string | null): Promise<NamedResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

      const name = rawName.trim().replace(/\s+/g, ' ')
      const nameError = validateName(name, 'Location', LIMITS.locationName)
      if (nameError) return { ok: false, error: nameError }

      const safeRoomId = roomId && roomsRef.current.some((room) => room.id === roomId) ? roomId : null
      const existing = locationsRef.current.find(
        (location) => normalizeName(location.name) === normalizeName(name) && (location.roomId ?? null) === safeRoomId,
      )
      if (existing) return { ok: true, id: existing.id, existed: true }

      const location: LocationRecord = {
        id: newId(),
        name,
        roomId: safeRoomId,
        createdAt: new Date().toISOString(),
      }
      await db.put('locations', location)
      setLocationsBoth([...locationsRef.current, location])
      await persistAndQueue(db, { type: 'location.upsert', location })
      return { ok: true, id: location.id }
    },
    [persistAndQueue, setLocationsBoth],
  )

  const deleteLocation = useCallback(
    async (id: string): Promise<ActionResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }
      if (!locationsRef.current.some((location) => location.id === id)) {
        return { ok: false, error: 'Location not found.' }
      }

      const now = new Date().toISOString()
      const affected = new Map<string, ItemRecord>()
      const nextItems = itemsRef.current.map((item) => {
        if (item.locationId !== id) return item
        const updated = { ...item, locationId: null, updatedAt: now }
        affected.set(updated.id, updated)
        return updated
      })

      const tx = db.transaction(['locations', 'items'], 'readwrite')
      tx.objectStore('locations').delete(id)
      affected.forEach((item) => void tx.objectStore('items').put(item))
      await tx.done

      setLocationsBoth(locationsRef.current.filter((location) => location.id !== id))
      if (affected.size > 0) setItemsBoth(nextItems)
      await persistAndQueue(db, { type: 'location.delete', id })
      return { ok: true }
    },
    [persistAndQueue, setItemsBoth, setLocationsBoth],
  )

  const updateProfile = useCallback(
    async (rawFirstName: string, rawLastName: string): Promise<ActionResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

      const firstName = rawFirstName.trim().replace(/\s+/g, ' ')
      const lastName = rawLastName.trim().replace(/\s+/g, ' ')
      if (firstName.length > LIMITS.personName) {
        return { ok: false, error: `First name must be ${LIMITS.personName} characters or fewer.` }
      }
      if (lastName.length > LIMITS.personName) {
        return { ok: false, error: `Last name must be ${LIMITS.personName} characters or fewer.` }
      }
      if (!firstName && !lastName) {
        return { ok: false, error: 'Enter at least a first or last name.' }
      }

      const next: ProfileRecord = { firstName, lastName }
      profileRef.current = next
      setProfile(next)
      await setMeta(db, 'profile', next)
      await persistAndQueue(db, { type: 'profile.upsert', profile: next })
      return { ok: true }
    },
    [persistAndQueue],
  )

  const updatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch }
      writePreferences(next)
      return next
    })
  }, [])

  const ensureCategory = useCallback(
    async (name: string) => {
      const existing = categoriesRef.current.find((category) => normalizeName(category.name) === normalizeName(name))
      if (existing) return existing.id
      const result = await addCategory(name)
      return result.ok ? result.id : null
    },
    [addCategory],
  )

  const ensureRoom = useCallback(
    async (name: string) => {
      const existing = roomsRef.current.find((room) => normalizeName(room.name) === normalizeName(name))
      if (existing) return existing.id
      const result = await addRoom(name)
      return result.ok ? result.id : null
    },
    [addRoom],
  )

  const resolveLocationForItem = useCallback(
    async (name: string, roomId: string | null) => {
      const target = normalizeName(name)
      const match =
        locationsRef.current.find((location) => normalizeName(location.name) === target && location.roomId === roomId) ??
        locationsRef.current.find((location) => normalizeName(location.name) === target && location.roomId === null)
      if (match) return match.id
      const result = await addLocation(name, roomId)
      return result.ok ? result.id : null
    },
    [addLocation],
  )

  const importGuestData = useCallback(async (): Promise<ImportResult> => {
    if (mode !== 'cloud') return { ok: false, error: 'Log in to move guest items into your account.' }
    if (!dbRef.current) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

    let guestDb: ScopeDb
    try {
      guestDb = await openScopeDb(GUEST_SCOPE)
    } catch {
      return { ok: false, error: 'Could not read guest data on this device.' }
    }

    const [guestItems, guestCategories, guestRooms, guestLocations] = await Promise.all([
      guestDb.getAll('items'),
      guestDb.getAll('categories'),
      guestDb.getAll('rooms'),
      guestDb.getAll('locations'),
    ])

    if (guestItems.length === 0) {
      setHasGuestData(false)
      return { ok: true, imported: 0, skipped: 0 }
    }

    const guestCategoryNames = new Map(guestCategories.map((category) => [category.id, category.name]))
    const guestRoomNames = new Map(guestRooms.map((room) => [room.id, room.name]))
    const guestLocationNames = new Map(guestLocations.map((location) => [location.id, location.name]))
    const roomNameById = new Map(roomsRef.current.map((room) => [room.id, room.name]))
    const fingerprints = new Set(itemsRef.current.map((item) => cloudFingerprint(item, roomNameById)))

    let imported = 0
    let skipped = 0

    await withBulk(async () => {
      for (const guestItem of guestItems) {
        const roomName = guestItem.roomId ? (guestRoomNames.get(guestItem.roomId) ?? null) : null
        const fingerprint = fingerprintFromNames(guestItem.name, roomName, guestItem.exactLocation)
        if (fingerprints.has(fingerprint)) {
          skipped += 1
          continue
        }

        const categoryName = guestItem.categoryId ? (guestCategoryNames.get(guestItem.categoryId) ?? null) : null
        const locationName = guestItem.locationId ? (guestLocationNames.get(guestItem.locationId) ?? null) : null
        const categoryId = categoryName ? await ensureCategory(categoryName) : null
        const roomId = roomName ? await ensureRoom(roomName) : null
        const locationId = locationName ? await resolveLocationForItem(locationName, roomId) : null

        const result = await addItem(
          {
            name: guestItem.name,
            categoryId,
            roomId,
            locationId,
            exactLocation: guestItem.exactLocation,
            notes: guestItem.notes,
            imageData: guestItem.imageData,
          },
          { isFavourite: guestItem.isFavourite, createdAt: guestItem.createdAt },
        )

        if (result.ok) {
          imported += 1
          fingerprints.add(fingerprint)
        } else {
          skipped += 1
        }
      }
    })

    await clearAllData(guestDb)
    setHasGuestData(false)
    return { ok: true, imported, skipped }
  }, [mode, withBulk, ensureCategory, ensureRoom, resolveLocationForItem, addItem])

  const exportBackup = useCallback(async (): Promise<ExportResult> => {
    if (!dbRef.current) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

    const resolveImage = async (item: ItemRecord) => {
      if (item.imageData) return item.imageData
      const path = item.imagePath
      if (!path || mode !== 'cloud') return null

      let url = signedRef.current[path]
      if (!url) {
        try {
          const urls = await fetchSignedUrls(createClient(), [path])
          url = urls[path]
          mergeSignedUrls(urls)
        } catch {
          return null
        }
      }
      if (!url) return null
      return signedUrlToDataUrl(url)
    }

    try {
      const backup = await buildBackupFile({
        profile: profileRef.current,
        categories: categoriesRef.current,
        rooms: roomsRef.current,
        locations: locationsRef.current,
        items: itemsRef.current,
        resolveImage,
      })
      const filename = `kahan-hai-backup-${new Date().toISOString().slice(0, 10)}.json`
      return { ok: true, backup, filename }
    } catch (error) {
      console.error('[v0] backup export failed', error)
      return { ok: false, error: 'Could not build the backup. Please try again.' }
    }
  }, [mode, mergeSignedUrls])

  const restoreBackup = useCallback(
    async (fileText: string): Promise<RestoreResult> => {
      const db = dbRef.current
      if (!db) return { ok: false, error: 'Storage is still opening. Please try again in a moment.' }

      let backup: BackupFile
      try {
        backup = parseBackupFile(fileText)
      } catch (error) {
        return {
          ok: false,
          error: error instanceof BackupError ? error.message : 'That file could not be read.',
        }
      }

      let categoriesAdded = 0
      let roomsAdded = 0
      let locationsAdded = 0
      let imported = 0
      let skipped = 0

      await withBulk(async () => {
        for (const name of backup.categories) {
          const result = await addCategory(name)
          if (result.ok && !result.existed) categoriesAdded += 1
        }
        for (const name of backup.rooms) {
          const result = await addRoom(name)
          if (result.ok && !result.existed) roomsAdded += 1
        }
        for (const location of backup.locations) {
          const roomId = location.room ? await ensureRoom(location.room) : null
          const result = await addLocation(location.name, roomId)
          if (result.ok && !result.existed) locationsAdded += 1
        }

        const roomNameById = new Map(roomsRef.current.map((room) => [room.id, room.name]))
        const fingerprints = new Set(itemsRef.current.map((item) => cloudFingerprint(item, roomNameById)))

        for (const item of backup.items) {
          const fingerprint = fingerprintFromNames(item.name, item.room, item.exactLocation)
          if (fingerprints.has(fingerprint)) {
            skipped += 1
            continue
          }

          const categoryId = item.category ? await ensureCategory(item.category) : null
          const roomId = item.room ? await ensureRoom(item.room) : null
          const locationId = item.location ? await resolveLocationForItem(item.location, roomId) : null

          const result = await addItem(
            {
              name: item.name,
              categoryId,
              roomId,
              locationId,
              exactLocation: item.exactLocation,
              notes: item.notes,
              imageData: item.image,
            },
            { isFavourite: item.isFavourite, createdAt: item.createdAt },
          )

          if (result.ok) {
            imported += 1
            fingerprints.add(fingerprint)
          } else {
            skipped += 1
          }
        }

        if (mode === 'guest' && !profileRef.current.firstName && !profileRef.current.lastName) {
          if (backup.profile.firstName || backup.profile.lastName) {
            profileRef.current = backup.profile
            setProfile(backup.profile)
            await setMeta(db, 'profile', backup.profile)
          }
        }
      })

      return { ok: true, imported, skipped, categoriesAdded, roomsAdded, locationsAdded }
    },
    [mode, withBulk, addCategory, addRoom, addLocation, ensureCategory, ensureRoom, resolveLocationForItem, addItem],
  )

  const getImageUrl = useCallback(
    (item: ItemRecord) => {
      if (item.imageData) return item.imageData
      if (item.imagePath) return signedUrls[item.imagePath]
      return undefined
    },
    [signedUrls],
  )

  const value = useMemo<AppDataValue>(
    () => ({
      mode,
      user,
      status,
      items,
      categories,
      rooms,
      locations,
      profile,
      syncState,
      online,
      pendingCount,
      lastSyncError,
      lastSyncAt,
      preferences,
      hasGuestData,
      imageCacheVersion,
      getImageUrl,
      refresh,
      addItem,
      updateItem,
      deleteItem,
      toggleFavourite,
      addCategory,
      deleteCategory,
      addRoom,
      deleteRoom,
      addLocation,
      deleteLocation,
      updateProfile,
      updatePreferences,
      importGuestData,
      exportBackup,
      restoreBackup,
    }),
    [
      mode,
      user,
      status,
      items,
      categories,
      rooms,
      locations,
      profile,
      syncState,
      online,
      pendingCount,
      lastSyncError,
      lastSyncAt,
      preferences,
      hasGuestData,
      imageCacheVersion,
      getImageUrl,
      refresh,
      addItem,
      updateItem,
      deleteItem,
      toggleFavourite,
      addCategory,
      deleteCategory,
      addRoom,
      deleteRoom,
      addLocation,
      deleteLocation,
      updateProfile,
      updatePreferences,
      importGuestData,
      exportBackup,
      restoreBackup,
    ],
  )

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}
