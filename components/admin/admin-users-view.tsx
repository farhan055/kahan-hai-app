'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { ChevronLeft, ChevronRight, Loader2, Search, Users } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { formatDateTime } from '@/lib/admin/present'

type SavedItem = {
  id: string
  name: string
  category: string | null
  room: string | null
  location: string | null
  exactLocation: string
  notes: string
  hasPhoto: boolean
  isFavourite: boolean
  createdAt: string
  updatedAt: string
}

type RegisteredUser = {
  id: string
  email: string
  name: string
  confirmed: boolean
  createdAt: string
  items: SavedItem[]
}

type UsersResponse = {
  ok?: boolean
  error?: string
  page: number
  pageSize: number
  hasMore: boolean
  itemLimitReached: boolean
  users: RegisteredUser[]
}

async function fetchUsers(url: string): Promise<UsersResponse> {
  const response = await fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } })
  const payload = (await response.json().catch(() => null)) as UsersResponse | null
  if (response.status === 403) throw new Error('Your admin session has expired. Sign in again.')
  if (!response.ok || !payload?.ok) throw new Error(payload?.error ?? 'Could not load registered users.')
  return payload
}

export function AdminUsersView() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, error, isLoading, isValidating } = useSWR<UsersResponse>(`/api/admin/users?page=${page}`, fetchUsers, {
    keepPreviousData: true,
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return data?.users ?? []
    return (data?.users ?? []).filter((user) =>
      [user.email, user.name, ...user.items.flatMap((item) => [item.name, item.room ?? '', item.location ?? ''])]
        .join(' ')
        .toLowerCase()
        .includes(query),
    )
  }, [data?.users, search])

  return (
    <div className="fade-up flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Account records"
        icon={<Users className="size-3.5" aria-hidden />}
        title="Registered users & saved items"
        description="Admin-only view of account status and the saved item details associated with each registered user. Photos are indicated without exposing private storage paths."
      />

      <section aria-labelledby="registered-users-heading" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="registered-users-heading" className="text-lg font-extrabold text-foreground">Account records</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Page {page} · {data?.users.length ?? 0} users · {isValidating ? 'Refreshing…' : 'Sorted by Supabase account page'}
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <label htmlFor="users-search" className="sr-only">Filter this page</label>
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="users-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Filter email, name or saved item"
              className="h-10 rounded-xl ps-10"
            />
          </div>
        </div>

        {error ? <FormMessage tone="error" className="mt-4">{error.message}</FormMessage> : null}
        {data?.itemLimitReached ? (
          <FormMessage tone="info" className="mt-4">This page contains more than 5,000 saved items; the most recently updated results are shown.</FormMessage>
        ) : null}

        {isLoading && !data ? (
          <div role="status" className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Loading registered user records…
          </div>
        ) : visibleUsers.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-8 text-center text-sm text-muted-foreground">
            {search ? 'No user or item matches this filter on the current page.' : 'No registered users found.'}
          </p>
        ) : (
          <ul className="mt-5 flex flex-col gap-3">
            {visibleUsers.map((user) => (
              <li key={user.id} className="rounded-2xl border border-border bg-background p-4 sm:p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-all text-sm font-extrabold text-foreground">{user.email || 'Email unavailable'}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{user.name || 'Name not set'} · {user.items.length} shown saved item{user.items.length === 1 ? '' : 's'}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-muted px-2.5 py-1 font-bold capitalize text-muted-foreground">{user.confirmed ? 'Confirmed' : 'Unconfirmed'}</span>
                    <span className="text-muted-foreground">Joined {formatDateTime(user.createdAt)}</span>
                  </div>
                </div>
                <p className="mt-2 break-all text-[11px] text-muted-foreground">User ID: {user.id}</p>

                {user.items.length > 0 ? (
                  <ul className="mt-4 flex flex-col gap-2 border-t border-border pt-3">
                    {user.items.map((item) => (
                      <li key={item.id} className="rounded-xl bg-muted/60 p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-foreground">{item.name}</p>
                          {item.hasPhoto ? <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-bold text-primary-deep">Photo saved</span> : null}
                          {item.isFavourite ? <span className="text-[11px] font-bold text-primary">Favourite</span> : null}
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                          {[item.category, item.room, item.location, item.exactLocation].filter(Boolean).join(' · ') || 'No location details'}
                        </p>
                        {item.notes ? <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/85">{item.notes}</p> : null}
                        <p className="mt-2 text-[11px] text-muted-foreground">Saved {formatDateTime(item.createdAt)} · Updated {formatDateTime(item.updatedAt)}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">No saved items for this account.</p>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || isValidating} className="h-10 rounded-xl border-border bg-card px-3 text-sm font-bold text-foreground hover:bg-muted">
            <ChevronLeft className="size-4" aria-hidden /> Previous
          </Button>
          <p className="text-sm font-semibold text-muted-foreground">Page {page}</p>
          <Button type="button" variant="outline" onClick={() => setPage((value) => value + 1)} disabled={!data?.hasMore || isValidating} className="h-10 rounded-xl border-border bg-card px-3 text-sm font-bold text-foreground hover:bg-muted">
            Next <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      </section>
    </div>
  )
}
