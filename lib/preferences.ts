import type { AppPreferences } from '@/lib/types'

const STORAGE_KEY = 'kh_prefs'

export const DEFAULT_PREFERENCES: AppPreferences = {
  confirmDelete: true,
  showPhotos: true,
}

export function readPreferences(): AppPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PREFERENCES
    const parsed = JSON.parse(raw) as Partial<AppPreferences>
    return {
      confirmDelete: parsed.confirmDelete !== false,
      showPhotos: parsed.showPhotos !== false,
    }
  } catch {
    return DEFAULT_PREFERENCES
  }
}

export function writePreferences(preferences: AppPreferences) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
  } catch {
    // Private browsing can block storage; preferences just won't persist.
  }
}
