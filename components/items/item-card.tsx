'use client'

import Link from 'next/link'
import { Heart } from 'lucide-react'
import { ItemImage } from '@/components/items/item-image'
import { useAppData } from '@/components/providers/app-data-provider'
import { formatRelativeDate } from '@/lib/items'
import type { ItemRecord } from '@/lib/types'
import { cn } from '@/lib/utils'

type ItemCardProps = {
  item: ItemRecord
  showDate?: boolean
}

export function ItemCard({ item, showDate = false }: ItemCardProps) {
  const { categories, rooms, toggleFavourite } = useAppData()

  const category = item.categoryId ? categories.find((entry) => entry.id === item.categoryId)?.name : undefined
  const room = item.roomId ? rooms.find((entry) => entry.id === item.roomId)?.name : undefined
  const meta = [category, room].filter(Boolean).join(' • ') || 'No category yet'

  return (
    <div className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft transition-shadow hover:shadow-card">
      <Link
        href={`/items/${item.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <ItemImage item={item} className="size-16 rounded-xl sm:size-[72px]" iconClassName="size-6" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-bold text-foreground">{item.name}</span>
          <span className="mt-0.5 block truncate text-sm text-muted-foreground">{meta}</span>
          {showDate ? (
            <span className="mt-0.5 block text-xs text-muted-foreground">Added {formatRelativeDate(item.createdAt)}</span>
          ) : null}
        </span>
      </Link>

      <button
        type="button"
        onClick={() => void toggleFavourite(item.id)}
        aria-pressed={item.isFavourite}
        aria-label={item.isFavourite ? `Remove ${item.name} from favourites` : `Add ${item.name} to favourites`}
        className="grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-primary"
      >
        <Heart className={cn('size-5', item.isFavourite && 'fill-primary text-primary')} aria-hidden />
      </button>
    </div>
  )
}
