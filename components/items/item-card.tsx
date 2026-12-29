
'use client'

import Link from 'next/link'
import { Heart } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { ItemImage } from '@/components/items/item-image'
import { useAppData } from '@/components/providers/app-data-provider'
import { formatRelativeDate } from '@/lib/items'
import type { ItemRecord } from '@/lib/types'
import { cn } from '@/lib/utils'

type ItemCardProps = {
  item: ItemRecord
  showDate?: boolean
}

const isNativeAndroid =
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

export function ItemCard({ item, showDate = false }: ItemCardProps) {
  const { categories, rooms, toggleFavourite } = useAppData()

  const category = item.categoryId
    ? categories.find((entry) => entry.id === item.categoryId)?.name
    : undefined

  const room = item.roomId
    ? rooms.find((entry) => entry.id === item.roomId)?.name
    : undefined

  const meta = [category, room].filter(Boolean).join(' • ') || 'No category yet'

  return (
    <div
      className={cn(
        'flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft transition-shadow hover:shadow-card',
        isNativeAndroid && 'gap-3 rounded-[22px] p-3.5 shadow-sm',
      )}
    >
      <Link
        href={`/items/${item.id}`}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-3 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-primary/25',
          isNativeAndroid && 'gap-3.5',
        )}
      >
        <ItemImage
          item={item}
          className={cn(
            'size-16 rounded-xl sm:size-[72px]',
            isNativeAndroid && 'size-[76px] shrink-0 rounded-2xl',
          )}
          iconClassName={cn('size-6', isNativeAndroid && 'size-7')}
        />

        <span className="min-w-0 flex-1">
          <span
            className={cn(
              'block truncate text-[15px] font-bold text-foreground',
              isNativeAndroid && 'text-[15px] leading-5',
            )}
          >
            {item.name}
          </span>

          <span
            className={cn(
              'mt-0.5 block truncate text-sm text-muted-foreground',
              isNativeAndroid && 'mt-1 text-[13px] leading-5',
            )}
          >
            {meta}
          </span>

          {showDate ? (
            <span
              className={cn(
                'mt-0.5 block text-xs text-muted-foreground',
                isNativeAndroid && 'mt-1 text-[11px]',
              )}
            >
              Added {formatRelativeDate(item.createdAt)}
            </span>
          ) : null}
        </span>
      </Link>

      <button
        type="button"
        onClick={() => void toggleFavourite(item.id)}
        aria-pressed={item.isFavourite}
        aria-label={
          item.isFavourite
            ? `Remove ${item.name} from favourites`
            : `Add ${item.name} to favourites`
        }
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-primary',
          isNativeAndroid && 'size-11 rounded-2xl',
        )}
      >
        <Heart
          className={cn(
            'size-5',
            isNativeAndroid && 'size-[21px]',
            item.isFavourite && 'fill-primary text-primary',
          )}
          aria-hidden
        />
      </button>
    </div>
  )
}
