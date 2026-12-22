'use client'

import { useMemo, useState } from 'react'
import { Bell } from 'lucide-react'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { CategoryGrid } from '@/components/home/category-grid'
import { HeroBanner } from '@/components/home/hero-banner'
import { RecentlyAdded } from '@/components/home/recently-added'
import { SearchField } from '@/components/home/search-field'
import { RECENT_ITEMS, searchItems } from '@/lib/sample-data'

function NotificationButton() {
  return (
    <button
      type="button"
      disabled
      className="grid size-11 shrink-0 place-items-center rounded-2xl border border-border bg-card text-foreground shadow-soft"
    >
      <Bell className="size-5" aria-hidden />
      <span className="sr-only">Notifications (coming soon)</span>
    </button>
  )
}

export function HomeDashboard() {
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchItems(RECENT_ITEMS, query), [query])

  return (
    <div className="fade-up">
      <h1 className="sr-only">Kahan Hai? home dashboard</h1>

      <header>
        <div className="flex items-center justify-between gap-3 md:hidden">
          <BrandLockup href="/home" />
          <NotificationButton />
        </div>

        <div className="mt-3 md:hidden">
          <SearchField id="home-search-mobile" value={query} onChange={setQuery} />
        </div>

        <div className="hidden items-center justify-between gap-4 md:flex">
          <SearchField
            id="home-search"
            value={query}
            onChange={setQuery}
            className="w-full max-w-xl"
          />
          <NotificationButton />
        </div>
      </header>

      <div className="mt-5 flex flex-col gap-7 md:mt-6 md:gap-8">
        <HeroBanner />
        <CategoryGrid />
        <RecentlyAdded items={results} query={query} />
      </div>
    </div>
  )
}
