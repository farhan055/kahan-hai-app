import type { ReactNode } from 'react'
import Link from 'next/link'
import { ItemCard } from '@/components/items/item-card'
import type { ItemRecord } from '@/lib/types'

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
  return (
    <section aria-labelledby={`${id}-title`} className={className}>
      <div className="flex items-center justify-between gap-4">
        <h2 id={`${id}-title`} className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
          {title}
        </h2>
        {viewAllHref && items.length > 0 ? (
          <Link href={viewAllHref} className="text-sm font-bold text-primary hover:underline">
            {viewAllLabel}
            <span className="sr-only"> — {title}</span>
          </Link>
        ) : null}
      </div>

      {items.length > 0 ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:gap-4">
          {items.map((item) => (
            <li key={item.id} className="flex">
              <ItemCard item={item} showDate={showDate} />
            </li>
          ))}
        </ul>
      ) : (
        empty ?? null
      )}
    </section>
  )
}
