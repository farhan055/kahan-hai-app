'use client'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { Capacitor } from '@capacitor/core'
import { ItemCard } from '@/components/items/item-card'
import type { ItemRecord } from '@/lib/types'
import { cn } from '@/lib/utils'

type ItemSectionProps = {
  id: string
  title: string
  items: ItemRecord[]
  viewAllHref?: string
  viewAllLabel?: string
  showDate?: boolean
  empty?: ReactNode
  className?: string
}

export function ItemSection({
  id,
  title,
  items,
  viewAllHref,
  viewAllLabel = 'View All',
  showDate = false,
  empty,
  className,
}: ItemSectionProps) {
  const isNativeAndroid =
    Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={className}
    >
      <div className="flex items-center justify-between gap-4">
        <h2
          id={`${id}-title`}
          className={cn(
            'text-lg font-extrabold tracking-tight text-foreground sm:text-xl',
            isNativeAndroid && 'text-[19px]',
          )}
        >
          {title}
        </h2>

        {viewAllHref && items.length > 0 ? (
          <Link
            href={viewAllHref}
            className={cn(
              'text-sm font-bold text-primary hover:underline',
              isNativeAndroid && 'shrink-0 text-[13px]',
            )}
          >
            {viewAllLabel}
            <span className="sr-only"> — {title}</span>
          </Link>
        ) : null}
      </div>

      {items.length > 0 ? (
        <ul
          className={cn(
            'mt-4 grid gap-3 sm:grid-cols-2 lg:gap-4',
            isNativeAndroid && 'mt-3 grid-cols-1 gap-3',
          )}
        >
          {items.map((item) => (
            <li key={item.id} className="flex min-w-0">
              <ItemCard
                item={item}
                showDate={showDate}
              />
            </li>
          ))}
        </ul>
      ) : (
        empty ?? null
      )}
    </section>
  )
}
