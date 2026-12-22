'use client'

import Link from 'next/link'
import { Clock, Plus } from 'lucide-react'
import { ItemCard } from '@/components/items/item-card'
import { useAppData } from '@/components/providers/app-data-provider'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { PageLoading } from '@/components/ui/page-loading'
import { cn } from '@/lib/utils'

export function RecentView() {
  const { status, items } = useAppData()

  if (status === 'loading') return <PageLoading />

  return (
    <div className="fade-up flex flex-col gap-5">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Recently Added</h1>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            Everything you have saved, newest first.
          </p>
        </div>
        <Link
          href="/items/new"
          className={cn(buttonVariants(), 'hidden h-11 shrink-0 rounded-xl px-5 text-[15px] font-bold sm:inline-flex')}
        >
          <Plus className="size-5" aria-hidden />
          Add Item
        </Link>
      </header>

      {items.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No items yet"
          description="As soon as you add your first cheez, it will appear here and on your dashboard."
          action={
            <Link href="/items/new" className={cn(buttonVariants(), 'h-11 rounded-xl px-5 text-[15px] font-bold')}>
              Add your first item
            </Link>
          }
        />
      ) : (
        <>
          <p role="status" aria-live="polite" className="text-sm font-semibold text-muted-foreground">
            {items.length} {items.length === 1 ? 'item' : 'items'} saved
          </p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:gap-4">
            {items.map((item) => (
              <li key={item.id} className="flex">
                <ItemCard item={item} showDate />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
