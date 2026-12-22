'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Camera, PackageSearch, Search, SearchX, X } from 'lucide-react'
import { ItemCard } from '@/components/items/item-card'
import { useAppData } from '@/components/providers/app-data-provider'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { PageLoading } from '@/components/ui/page-loading'
import { Select } from '@/components/ui/select'
import { normalizeName } from '@/lib/items'
import { cn } from '@/lib/utils'

const UNCATEGORISED = 'uncategorised'

export function SearchView() {
  const searchParams = useSearchParams()
  const { status, items, categories, rooms, locations } = useAppData()

  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const [categoryFilter, setCategoryFilter] = useState(() => searchParams.get('category') ?? '')

  useEffect(() => {
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (categoryFilter) params.set('category', categoryFilter)
    const qs = params.toString()
    window.history.replaceState(null, '', qs ? `/search?${qs}` : '/search')
  }, [query, categoryFilter])

  const categoryName = useMemo(() => new Map(categories.map((category) => [category.id, category.name])), [categories])
  const roomName = useMemo(() => new Map(rooms.map((room) => [room.id, room.name])), [rooms])
  const locationName = useMemo(() => new Map(locations.map((location) => [location.id, location.name])), [locations])

  const knownCategoryIds = useMemo(() => new Set(categories.map((category) => category.id)), [categories])

  const results = useMemo(() => {
    const tokens = query
      .trim()
      .split(/\s+/)
      .map((token) => normalizeName(token))
      .filter(Boolean)

    return items.filter((item) => {
      const effectiveCategory = item.categoryId && knownCategoryIds.has(item.categoryId) ? item.categoryId : null

      if (categoryFilter === UNCATEGORISED) {
        if (effectiveCategory) return false
      } else if (categoryFilter) {
        if (effectiveCategory !== categoryFilter) return false
      }

      if (tokens.length === 0) return true

      const haystack = normalizeName(
        [
          item.name,
          effectiveCategory ? (categoryName.get(effectiveCategory) ?? '') : '',
          item.roomId ? (roomName.get(item.roomId) ?? '') : '',
          item.locationId ? (locationName.get(item.locationId) ?? '') : '',
          item.exactLocation,
          item.notes,
        ].join(' '),
      )
      return tokens.every((token) => haystack.includes(token))
    })
  }, [items, query, categoryFilter, knownCategoryIds, categoryName, roomName, locationName])

  if (status === 'loading') return <PageLoading />

  const term = query.trim()
  const hasFilter = Boolean(term) || Boolean(categoryFilter)

  function clearFilters() {
    setQuery('')
    setCategoryFilter('')
  }

  return (
    <div className="fade-up flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Search</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          Type a name, room, category or spot — results update as you type.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="search-query" className="sr-only">
            Search your items
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            id="search-query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. charger, passport, wardrobe…"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            className="h-12 w-full rounded-2xl border border-border bg-card pl-12 pr-12 text-[15px] text-foreground shadow-soft outline-none transition-colors placeholder:text-muted-foreground/80 focus:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/15 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:appearance-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search text"
              className="absolute right-2.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>

        <div className="sm:w-56">
          <label htmlFor="search-category" className="sr-only">
            Filter by category
          </label>
          <Select
            id="search-category"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
            <option value={UNCATEGORISED}>Uncategorised</option>
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p role="status" aria-live="polite" className="text-sm font-semibold text-muted-foreground">
          {items.length === 0
            ? 'No items saved yet'
            : `${results.length} ${results.length === 1 ? 'item' : 'items'} found`}
        </p>
        {hasFilter && results.length > 0 ? (
          <button type="button" onClick={clearFilters} className="text-sm font-bold text-primary hover:underline">
            Clear filters
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Camera}
          title="Nothing to search yet"
          description="Add your first item — then you can search by name, room or that exact hiding spot."
          action={
            <Link href="/items/new" className={cn(buttonVariants(), 'h-11 rounded-xl px-5 text-[15px] font-bold')}>
              Add your first item
            </Link>
          }
        />
      ) : results.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:gap-4">
          {results.map((item) => (
            <li key={item.id} className="flex">
              <ItemCard item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={term ? SearchX : PackageSearch}
          title={term ? `No items match "${term}"` : 'No items in this category'}
          description="Try a shorter word, check the spelling, or search for the room instead."
          action={
            <button
              type="button"
              onClick={clearFilters}
              className={cn(buttonVariants(), 'h-11 rounded-xl px-5 text-[15px] font-bold')}
            >
              Clear filters
            </button>
          }
        />
      )}
    </div>
  )
}
