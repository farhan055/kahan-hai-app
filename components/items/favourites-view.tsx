'use client'

import Link from 'next/link'
import { Heart } from 'lucide-react'
import { ItemCard } from '@/components/items/item-card'
import { useAppData } from '@/components/providers/app-data-provider'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { PageLoading } from '@/components/ui/page-loading'
import { cn } from '@/lib/utils'

export function FavouritesView() {
  const { status, items } = useAppData()

  if (status === 'loading') return <PageLoading />

  const favourites = items.filter((item) => item.isFavourite)

  return (
    <div className="fade-up flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Favourites</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          The cheezein you reach for most, pinned in one place.
        </p>
      </header>

      {favourites.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No favourites yet"
          description="Tap the heart on any item — it will show up here for quick access."
          action={
            <Link href="/recent" className={cn(buttonVariants(), 'h-11 rounded-xl px-5 text-[15px] font-bold')}>
              Browse your items
            </Link>
          }
        />
      ) : (
        <>
          <p role="status" aria-live="polite" className="text-sm font-semibold text-muted-foreground">
            {favourites.length} {favourites.length === 1 ? 'favourite' : 'favourites'}
          </p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:gap-4">
            {favourites.map((item) => (
              <li key={item.id} className="flex">
                <ItemCard item={item} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
