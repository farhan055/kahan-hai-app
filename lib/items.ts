import type { ItemRecord } from '@/lib/types'

export function normalizeName(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

/** Two items are treated as the same cheez when name, room and exact spot match. */
export function itemFingerprint(item: {
  name: string
  room?: string | null
  exactLocation?: string | null
  roomId?: string | null
}) {
  const room = item.room !== undefined ? item.room : (item.roomId ?? '')
  return [normalizeName(item.name), normalizeName(room ?? ''), normalizeName(item.exactLocation ?? '')].join('|')
}

export function sortItems(items: ItemRecord[], by: 'recent' | 'name' = 'recent') {
  const copy = [...items]
  if (by === 'name') {
    return copy.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  }
  return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function formatDate(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatRelativeDate(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  const seconds = Math.round((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'Just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  return formatDate(iso)
}

export function initialsOf(firstName?: string | null, lastName?: string | null) {
  const first = (firstName ?? '').trim().charAt(0)
  const last = (lastName ?? '').trim().charAt(0)
  return `${first}${last}`.toUpperCase()
}
