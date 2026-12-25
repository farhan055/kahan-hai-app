import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/auth'
import { createAdminClient } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const PAGE_SIZE = 50
const MAX_PAGE = 1000

export async function GET(request: Request) {
  const adminUser = await requireAdmin()
  if (!adminUser) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  const rawPage = new URL(request.url).searchParams.get('page') ?? '1'
  if (!/^\d{1,4}$/.test(rawPage) || Number(rawPage) < 1 || Number(rawPage) > MAX_PAGE) {
    return NextResponse.json({ ok: false, error: 'Invalid page.' }, { status: 400 })
  }
  const page = Number(rawPage)

  try {
    const admin = createAdminClient()
    const { data: authData, error: authError } = await admin.auth.admin.listUsers({ page, perPage: PAGE_SIZE })
    if (authError) throw new Error(authError.message)

    const registeredUsers = authData.users ?? []
    const userIds = registeredUsers.map((user) => user.id)
    if (userIds.length === 0) {
      return NextResponse.json({ ok: true, page, pageSize: PAGE_SIZE, hasMore: false, users: [] })
    }

    const [profilesResult, itemsResult, categoriesResult, roomsResult, locationsResult] = await Promise.all([
      admin.from('profiles').select('id, first_name, last_name').in('id', userIds),
      admin
        .from('items')
        .select('id, user_id, name, category_id, room_id, location_id, exact_location, notes, image_path, is_favourite, created_at, updated_at')
        .in('user_id', userIds)
        .order('created_at', { ascending: false })
        .limit(5000),
      admin.from('categories').select('id, name').in('user_id', userIds),
      admin.from('rooms').select('id, name').in('user_id', userIds),
      admin.from('locations').select('id, name').in('user_id', userIds),
    ])

    const lookupError = [profilesResult.error, itemsResult.error, categoriesResult.error, roomsResult.error, locationsResult.error].find(Boolean)
    if (lookupError) throw new Error(lookupError.message)

    const profiles = new Map((profilesResult.data ?? []).map((row) => [row.id, row]))
    const namesByCategory = new Map((categoriesResult.data ?? []).map((row) => [row.id, row.name]))
    const namesByRoom = new Map((roomsResult.data ?? []).map((row) => [row.id, row.name]))
    const namesByLocation = new Map((locationsResult.data ?? []).map((row) => [row.id, row.name]))
    const itemsByUser = new Map<string, Array<Record<string, unknown>>>()

    for (const item of itemsResult.data ?? []) {
      const list = itemsByUser.get(item.user_id) ?? []
      list.push({
        id: item.id,
        name: String(item.name ?? '').slice(0, 300),
        category: item.category_id ? namesByCategory.get(item.category_id) ?? null : null,
        room: item.room_id ? namesByRoom.get(item.room_id) ?? null : null,
        location: item.location_id ? namesByLocation.get(item.location_id) ?? null : null,
        exactLocation: String(item.exact_location ?? '').slice(0, 500),
        notes: String(item.notes ?? '').slice(0, 4000),
        hasPhoto: Boolean(item.image_path),
        isFavourite: Boolean(item.is_favourite),
        createdAt: item.created_at,
        updatedAt: item.updated_at,
      })
      itemsByUser.set(item.user_id, list)
    }

    const users = registeredUsers.map((user) => {
      const profile = profiles.get(user.id)
      const metadata = (user.user_metadata ?? {}) as { first_name?: unknown; last_name?: unknown }
      const firstName = profile?.first_name || (typeof metadata.first_name === 'string' ? metadata.first_name : '')
      const lastName = profile?.last_name || (typeof metadata.last_name === 'string' ? metadata.last_name : '')
      return {
        id: user.id,
        email: user.email ?? '',
        name: [firstName, lastName].filter(Boolean).join(' ').slice(0, 120),
        confirmed: Boolean(user.email_confirmed_at || user.confirmed_at),
        createdAt: user.created_at,
        items: itemsByUser.get(user.id) ?? [],
      }
    })

    return NextResponse.json({
      ok: true,
      page,
      pageSize: PAGE_SIZE,
      hasMore: registeredUsers.length === PAGE_SIZE,
      itemLimitReached: (itemsResult.data?.length ?? 0) === 5000,
      users,
    })
  } catch (error) {
    console.error('[v0] Admin user data query failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ ok: false, error: 'Could not load registered users and saved items.' }, { status: 500 })
  }
}
