import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { CategoryRecord, ItemRecord, LocationRecord, ProfileRecord, RoomRecord } from '@/lib/types'

export type OutboxDraft =
  | { type: 'item.upsert'; item: ItemRecord }
  | { type: 'item.delete'; id: string; imagePath: string | null; deletedAt?: string }
  | { type: 'category.upsert'; category: CategoryRecord }
  | { type: 'category.delete'; id: string }
  | { type: 'room.upsert'; room: RoomRecord }
  | { type: 'room.delete'; id: string }
  | { type: 'location.upsert'; location: LocationRecord }
  | { type: 'location.delete'; id: string }
  | { type: 'profile.upsert'; profile: ProfileRecord }

export type OutboxEntry = OutboxDraft & { key?: number; createdAt: number }

type MetaRow = { key: string; value: unknown }

export interface KahanDB extends DBSchema {
  items: { key: string; value: ItemRecord }
  categories: { key: string; value: CategoryRecord }
  rooms: { key: string; value: RoomRecord }
  locations: { key: string; value: LocationRecord }
  meta: { key: string; value: MetaRow }
  outbox: { key: number; value: OutboxEntry }
}

export type ScopeDb = IDBPDatabase<KahanDB>

export type DataSnapshot = {
  items: ItemRecord[]
  categories: CategoryRecord[]
  rooms: RoomRecord[]
  locations: LocationRecord[]
  profile?: ProfileRecord
}

const databases = new Map<string, Promise<ScopeDb>>()

/** One database per scope: "guest" for local-only mode, "user-<id>" for a signed-in cache. */
export function openScopeDb(scope: string): Promise<ScopeDb> {
  const existing = databases.get(scope)
  if (existing) return existing

  const promise = openDB<KahanDB>(`kahan-hai-${scope}`, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('items')) db.createObjectStore('items', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('categories')) db.createObjectStore('categories', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('rooms')) db.createObjectStore('rooms', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('locations')) db.createObjectStore('locations', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' })
      if (!db.objectStoreNames.contains('outbox')) {
        db.createObjectStore('outbox', { keyPath: 'key', autoIncrement: true })
      }
    },
    blocked() {
      console.warn('[v0] IndexedDB upgrade blocked by another tab')
    },
  }).catch((error) => {
    databases.delete(scope)
    throw error
  })

  databases.set(scope, promise)
  return promise
}

export async function enqueue(db: ScopeDb, draft: OutboxDraft) {
  return db.add('outbox', { ...draft, createdAt: Date.now() } as OutboxEntry)
}

export async function getMeta<T>(db: ScopeDb, key: string, fallback: T): Promise<T> {
  const row = await db.get('meta', key)
  return row === undefined ? fallback : (row.value as T)
}

export async function setMeta(db: ScopeDb, key: string, value: unknown) {
  await db.put('meta', { key, value })
}

export async function writeSnapshot(db: ScopeDb, snapshot: DataSnapshot) {
  // Requests are issued synchronously so the transaction stays active in every browser.
  const tx = db.transaction(['items', 'categories', 'rooms', 'locations'], 'readwrite')
  const items = tx.objectStore('items')
  const categories = tx.objectStore('categories')
  const rooms = tx.objectStore('rooms')
  const locations = tx.objectStore('locations')

  items.clear()
  categories.clear()
  rooms.clear()
  locations.clear()
  snapshot.items.forEach((item) => void items.put(item))
  snapshot.categories.forEach((category) => void categories.put(category))
  snapshot.rooms.forEach((room) => void rooms.put(room))
  snapshot.locations.forEach((location) => void locations.put(location))
  await tx.done
}

export async function clearAllData(db: ScopeDb) {
  const tx = db.transaction(['items', 'categories', 'rooms', 'locations', 'meta', 'outbox'], 'readwrite')
  tx.objectStore('items').clear()
  tx.objectStore('categories').clear()
  tx.objectStore('rooms').clear()
  tx.objectStore('locations').clear()
  tx.objectStore('meta').clear()
  tx.objectStore('outbox').clear()
  await tx.done
}
