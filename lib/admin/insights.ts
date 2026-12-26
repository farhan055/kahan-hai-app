import type { SupabaseClient } from '@supabase/supabase-js'
import { cleanFirstName, resolveUserFirstName } from '@/lib/auth/user-name'
import { getEmailConfig } from '@/lib/email/config'
import { createAdminClient } from '@/lib/email/send'
import { renderEmail } from '@/lib/email/templates'
import type { EmailKind } from '@/lib/email/types'
import type {
  AdminInsightItemRow,
  AdminInsightSupportRow,
  AdminInsightUserRow,
  AdminLogDetail,
  AdminLogRow,
  AdminUserOption,
} from './types'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PAGE_SIZE = 1000
const MAX_USER_PAGES = 5

type AuthUserRecord = {
  id: string
  email: string
  firstName: string
  lastName: string
  confirmed: boolean
  createdAt: string | null
  lastSignInAt: string | null
}

type ProfileNames = Map<string, { firstName: string; lastName: string }>

async function fetchProfileNames(admin: SupabaseClient): Promise<ProfileNames> {
  const names: ProfileNames = new Map()
  for (let page = 0; page < 50; page += 1) {
    const from = page * PAGE_SIZE
    const { data, error } = await admin
      .from('profiles')
      .select('id, first_name, last_name')
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)
    if (error) break

    const rows = (data ?? []) as Array<{ id: string; first_name: string | null; last_name: string | null }>
    for (const row of rows) {
      names.set(row.id, { firstName: cleanFirstName(row.first_name), lastName: cleanFirstName(row.last_name) })
    }
    if (rows.length < PAGE_SIZE) break
  }
  return names
}

async function listAuthUsers(admin: SupabaseClient): Promise<AuthUserRecord[]> {
  const users: AuthUserRecord[] = []

  for (let page = 1; page <= MAX_USER_PAGES; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PAGE_SIZE })
    if (error) throw new Error(error.message)

    const batch = data.users ?? []
    for (const user of batch) {
      const email = user.email?.trim()
      if (!email) continue
      const metadata = (user.user_metadata ?? {}) as { first_name?: unknown; last_name?: unknown }
      users.push({
        id: user.id,
        email,
        firstName: cleanFirstName(metadata.first_name),
        lastName: cleanFirstName(metadata.last_name),
        confirmed: Boolean(user.email_confirmed_at || user.confirmed_at),
        createdAt: user.created_at ?? null,
        lastSignInAt: user.last_sign_in_at ?? null,
      })
    }

    if (batch.length < PAGE_SIZE) break
  }

  return users
}

function mergeProfileNames(users: AuthUserRecord[], profiles: ProfileNames): AuthUserRecord[] {
  return users.map((user) => {
    const profile = profiles.get(user.id)
    if (!profile) return user
    return {
      ...user,
      firstName: profile.firstName || user.firstName,
      lastName: profile.lastName || user.lastName,
    }
  })
}

/** Finds registered accounts by email or name for the admin recipient picker. */
export async function searchRegisteredUsers(search: string, limit = 10): Promise<AdminUserOption[]> {
  const query = search.trim().toLowerCase()
  if (query.length < 2) return []

  const admin = createAdminClient()
  const [profiles, users] = await Promise.all([fetchProfileNames(admin), listAuthUsers(admin)])
  const merged = mergeProfileNames(users, profiles)

  return merged
    .map((user) => ({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      confirmed: user.confirmed,
    }))
    .filter((user) => {
      const fullName = `${user.firstName} ${user.lastName}`.trim().toLowerCase()
      return (
        user.email.toLowerCase().includes(query) ||
        fullName.includes(query) ||
        user.firstName.toLowerCase().includes(query) ||
        user.lastName.toLowerCase().includes(query)
      )
    })
    .sort((a, b) => Number(b.confirmed) - Number(a.confirmed))
    .slice(0, limit)
}

export async function listInsightUsers(): Promise<AdminInsightUserRow[]> {
  const admin = createAdminClient()
  const [profiles, users] = await Promise.all([fetchProfileNames(admin), listAuthUsers(admin)])
  const merged = mergeProfileNames(users, profiles)

  const itemCounts = new Map<string, number>()
  for (let page = 0; page < 50; page += 1) {
    const from = page * PAGE_SIZE
    const { data, error } = await admin
      .from('items')
      .select('user_id')
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)
    if (error || !data) break

    const rows = data as Array<{ user_id: string | null }>
    for (const row of rows) {
      if (!row.user_id) continue
      itemCounts.set(row.user_id, (itemCounts.get(row.user_id) ?? 0) + 1)
    }
    if (rows.length < PAGE_SIZE) break
  }

  return merged
    .map((user) => ({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      joinedAt: user.createdAt,
      confirmed: user.confirmed,
      lastSignInAt: user.lastSignInAt,
      itemsCount: itemCounts.get(user.id) ?? 0,
    }))
    .sort((a, b) => (b.joinedAt ?? '').localeCompare(a.joinedAt ?? ''))
}

export async function listInsightItems(): Promise<AdminInsightItemRow[]> {
  const admin = createAdminClient()

  const { data: itemRows, error } = await admin
    .from('items')
    .select('id, user_id, name, notes, exact_location, room_id, location_id, category_id, is_favourite, created_at')
    .order('created_at', { ascending: false })
    .limit(300)

  if (error) throw new Error(error.message)

  const items = (itemRows ?? []) as Array<{
    id: string
    user_id: string | null
    name: string
    notes: string | null
    exact_location: string | null
    room_id: string | null
    location_id: string | null
    category_id: string | null
    is_favourite: boolean | null
    created_at: string
  }>

  const roomIds = Array.from(new Set(items.map((item) => item.room_id).filter((id): id is string => Boolean(id))))
  const locationIds = Array.from(new Set(items.map((item) => item.location_id).filter((id): id is string => Boolean(id))))
  const categoryIds = Array.from(new Set(items.map((item) => item.category_id).filter((id): id is string => Boolean(id))))
  const ownerIds = new Set(items.map((item) => item.user_id).filter((id): id is string => Boolean(id)))

  const nameMap = async (table: 'rooms' | 'locations' | 'categories', ids: string[]) => {
    const map = new Map<string, string>()
    if (ids.length === 0) return map
    const { data } = await admin.from(table).select('id, name').in('id', ids.slice(0, 500))
    for (const row of (data ?? []) as Array<{ id: string; name: string | null }>) {
      if (row.name) map.set(row.id, row.name)
    }
    return map
  }

  const [roomNames, locationNames, categoryNames, profiles, users] = await Promise.all([
    nameMap('rooms', roomIds),
    nameMap('locations', locationIds),
    nameMap('categories', categoryIds),
    fetchProfileNames(admin),
    listAuthUsers(admin),
  ])

  const ownerNames = new Map<string, { email: string; name: string }>()
  for (const user of mergeProfileNames(users, profiles)) {
    const fullName = `${user.firstName} ${user.lastName}`.trim()
    ownerNames.set(user.id, { email: user.email, name: fullName })
  }

  return items.map((item) => {
    const owner = item.user_id ? ownerNames.get(item.user_id) : undefined
    return {
      id: item.id,
      name: item.name,
      notes: item.notes,
      exactLocation: item.exact_location,
      room: item.room_id ? (roomNames.get(item.room_id) ?? null) : null,
      location: item.location_id ? (locationNames.get(item.location_id) ?? null) : null,
      category: item.category_id ? (categoryNames.get(item.category_id) ?? null) : null,
      isFavourite: Boolean(item.is_favourite),
      createdAt: item.created_at,
      ownerEmail: owner?.email ?? null,
      ownerName: owner?.name ? owner.name : null,
    }
  })
}

export async function listInsightSupport(): Promise<AdminInsightSupportRow[]> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('support_messages')
    .select('id, reference_id, user_id, name, email, subject, category, status, message, created_at')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw new Error(error.message)

  return ((data ?? []) as Array<{
    id: string
    reference_id: string | null
    user_id: string | null
    name: string
    email: string
    subject: string
    category: string
    status: string
    message: string
    created_at: string
  }>).map((row) => ({
    id: row.id,
    referenceId: row.reference_id,
    userId: row.user_id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    category: row.category,
    status: row.status,
    message: row.message,
    createdAt: row.created_at,
  }))
}

export async function listInsightEmails(status: 'pending' | 'sent' | 'failed'): Promise<AdminLogRow[]> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('email_logs')
    .select('id, kind, transport, to_email, subject, status, attempts, last_error, created_at, sent_at')
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw new Error(error.message)
  return (data ?? []) as AdminLogRow[]
}

export async function getLogDetail(id: string): Promise<AdminLogDetail | null> {
  if (!UUID_PATTERN.test(id)) return null

  const admin = createAdminClient()
  const { data, error } = await admin.from('email_logs').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null

  const row = data as AdminLogRow & {
    reply_to: string | null
    provider_message_id: string | null
    updated_at: string | null
    dedupe_key: string | null
    user_id: string | null
    metadata: Record<string, unknown> | null
  }

  // Auth emails never store their security link or token, so re-rendering only shows safe content.
  const rendered = renderEmail(row.kind as EmailKind, row.metadata ?? {}, getEmailConfig())

  return {
    id: row.id,
    kind: row.kind,
    transport: row.transport,
    to_email: row.to_email,
    subject: row.subject,
    status: row.status,
    attempts: row.attempts,
    last_error: row.last_error,
    created_at: row.created_at,
    sent_at: row.sent_at,
    reply_to: row.reply_to ?? null,
    provider_message_id: row.provider_message_id ?? null,
    updated_at: row.updated_at ?? null,
    dedupe_key: row.dedupe_key ?? null,
    user_id: row.user_id ?? null,
    metadata: row.metadata ?? null,
    html: rendered.html,
    text: rendered.text,
  }
}

/** First name for the signed-in admin, used to greet admin-only test emails. */
export async function resolveAdminFirstName(email: string): Promise<string> {
  try {
    const admin = createAdminClient()
    const { data } = await admin.rpc('find_user_by_email', { p_email: email })
    const rows = (Array.isArray(data) ? data : data ? [data] : []) as Array<{ id: string; first_name: string | null }>
    const user = rows[0]
    if (!user) return ''
    return await resolveUserFirstName(admin, user.id, user.first_name ?? '')
  } catch {
    return ''
  }
}

export function displayName(firstName: string, lastName: string, email?: string): string {
  const name = `${cleanFirstName(firstName)} ${cleanFirstName(lastName)}`.trim()
  return name || email || 'Unnamed user'
}
