export type ItemRecord = {
  id: string
  name: string
  categoryId: string | null
  roomId: string | null
  locationId: string | null
  exactLocation: string
  notes: string
  /** Storage object path for signed-in users. */
  imagePath: string | null
  /** Locally cached compressed data URL (also the source of truth in guest mode). */
  imageData: string | null
  /** True when the local photo was added or changed and still needs uploading. */
  imageDirty: boolean
  isFavourite: boolean
  createdAt: string
  updatedAt: string
}

export type CategoryRecord = {
  id: string
  name: string
  createdAt: string
}

export type RoomRecord = {
  id: string
  name: string
  createdAt: string
}

export type LocationRecord = {
  id: string
  name: string
  roomId: string | null
  createdAt: string
}

export type ProfileRecord = {
  firstName: string
  lastName: string
}

export type ItemInput = {
  name: string
  categoryId: string | null
  roomId: string | null
  locationId: string | null
  exactLocation: string
  notes: string
  imageData: string | null
  /** True when the user explicitly removed the photo (even if no local copy was cached). */
  imageCleared?: boolean
}

export type AppPreferences = {
  confirmDelete: boolean
  showPhotos: boolean
}

export type BackupItem = {
  name: string
  category: string | null
  room: string | null
  location: string | null
  exactLocation: string
  notes: string
  image: string | null
  isFavourite: boolean
  createdAt: string
}

export type BackupFile = {
  app: 'kahan-hai'
  version: 1
  exportedAt: string
  profile: ProfileRecord
  categories: string[]
  rooms: string[]
  locations: { name: string; room: string | null }[]
  items: BackupItem[]
}
