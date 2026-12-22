import { LIMITS } from '@/lib/defaults'
import { isImageDataUrl } from '@/lib/images'
import type {
  BackupFile,
  BackupItem,
  CategoryRecord,
  ItemRecord,
  LocationRecord,
  ProfileRecord,
  RoomRecord,
} from '@/lib/types'

const MAX_ITEMS = 5000
const MAX_NAMED_ENTRIES = 200

export class BackupError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupError'
  }
}

type BuildInput = {
  profile: ProfileRecord
  categories: CategoryRecord[]
  rooms: RoomRecord[]
  locations: LocationRecord[]
  items: ItemRecord[]
  resolveImage: (item: ItemRecord) => Promise<string | null>
}

export async function buildBackupFile(input: BuildInput): Promise<BackupFile> {
  const categoryNames = new Map(input.categories.map((category) => [category.id, category.name]))
  const roomNames = new Map(input.rooms.map((room) => [room.id, room.name]))
  const locationNames = new Map(input.locations.map((location) => [location.id, location.name]))

  const items: BackupItem[] = []
  for (const item of input.items) {
    let image: string | null = null
    try {
      const resolved = await input.resolveImage(item)
      if (resolved && isImageDataUrl(resolved) && resolved.length <= LIMITS.backupImageChars) {
        image = resolved
      }
    } catch (error) {
      console.warn('[v0] backup skipped one photo:', error)
    }

    items.push({
      name: item.name,
      category: item.categoryId ? (categoryNames.get(item.categoryId) ?? null) : null,
      room: item.roomId ? (roomNames.get(item.roomId) ?? null) : null,
      location: item.locationId ? (locationNames.get(item.locationId) ?? null) : null,
      exactLocation: item.exactLocation,
      notes: item.notes,
      image,
      isFavourite: item.isFavourite,
      createdAt: item.createdAt,
    })
  }

  return {
    app: 'kahan-hai',
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: input.profile,
    categories: input.categories.map((category) => category.name),
    rooms: input.rooms.map((room) => room.name),
    locations: input.locations.map((location) => ({
      name: location.name,
      room: location.roomId ? (roomNames.get(location.roomId) ?? null) : null,
    })),
    items,
  }
}

function readText(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function readOptionalName(value: unknown, max: number) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim().replace(/\s+/g, ' ').slice(0, max)
  return trimmed || null
}

function readIsoDate(value: unknown) {
  if (typeof value !== 'string') return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function readNameList(value: unknown, max: number) {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const names: string[] = []

  for (const entry of value.slice(0, MAX_NAMED_ENTRIES)) {
    const name = readOptionalName(entry, max)
    if (!name) continue
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    names.push(name)
  }

  return names
}

export function parseBackupFile(text: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('That file is not valid JSON. Choose a Kahan Hai? backup (.json) file.')
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new BackupError('That file is not a Kahan Hai? backup.')
  }

  const data = raw as Record<string, unknown>
  if (data.app !== 'kahan-hai') {
    throw new BackupError('That file is not a Kahan Hai? backup.')
  }
  if (data.version !== 1) {
    throw new BackupError('This backup version is not supported. Only version 1 backups can be restored.')
  }

  const categories = readNameList(data.categories, LIMITS.categoryName)
  const rooms = readNameList(data.rooms, LIMITS.roomName)

  const locations: BackupFile['locations'] = []
  const seenLocations = new Set<string>()
  if (Array.isArray(data.locations)) {
    for (const entry of data.locations.slice(0, MAX_NAMED_ENTRIES)) {
      const source = typeof entry === 'string' ? { name: entry, room: null } : entry
      if (!source || typeof source !== 'object') continue
      const record = source as Record<string, unknown>
      const name = readOptionalName(record.name, LIMITS.locationName)
      if (!name) continue
      const room = readOptionalName(record.room, LIMITS.roomName)
      const key = `${name.toLowerCase()}|${(room ?? '').toLowerCase()}`
      if (seenLocations.has(key)) continue
      seenLocations.add(key)
      locations.push({ name, room })
    }
  }

  const rawItems = Array.isArray(data.items) ? data.items : []
  if (rawItems.length > MAX_ITEMS) {
    throw new BackupError(`This backup has too many items. The limit is ${MAX_ITEMS}.`)
  }

  const items: BackupItem[] = []
  rawItems.forEach((value, index) => {
    if (!value || typeof value !== 'object') {
      throw new BackupError(`Item ${index + 1} in this backup is not valid.`)
    }
    const entry = value as Record<string, unknown>
    const name = readOptionalName(entry.name, LIMITS.itemName)
    if (!name) {
      throw new BackupError(`Item ${index + 1} in this backup has no name.`)
    }
    const image =
      isImageDataUrl(entry.image) && entry.image.length <= LIMITS.backupImageChars ? entry.image : null

    items.push({
      name,
      category: readOptionalName(entry.category, LIMITS.categoryName),
      room: readOptionalName(entry.room, LIMITS.roomName),
      location: readOptionalName(entry.location, LIMITS.locationName),
      exactLocation: readText(entry.exactLocation, LIMITS.exactLocation),
      notes: readText(entry.notes, LIMITS.notes),
      image,
      isFavourite: entry.isFavourite === true,
      createdAt: readIsoDate(entry.createdAt) ?? new Date().toISOString(),
    })
  })

  const profileRaw =
    data.profile && typeof data.profile === 'object' && !Array.isArray(data.profile)
      ? (data.profile as Record<string, unknown>)
      : {}

  return {
    app: 'kahan-hai',
    version: 1,
    exportedAt: readIsoDate(data.exportedAt) ?? new Date().toISOString(),
    profile: {
      firstName: readText(profileRaw.firstName, LIMITS.personName),
      lastName: readText(profileRaw.lastName, LIMITS.personName),
    },
    categories,
    rooms,
    locations,
    items,
  }
}
