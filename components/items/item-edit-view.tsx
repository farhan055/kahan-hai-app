'use client'

import Link from 'next/link'
import { ArrowLeft, PackageSearch } from 'lucide-react'
import { ItemForm } from '@/components/items/item-form'
import { useAppData } from '@/components/providers/app-data-provider'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { PageLoading } from '@/components/ui/page-loading'
import { cn } from '@/lib/utils'

export function ItemEditView({ id }: { id: string }) {
  const { status, items } = useAppData()

  if (status === 'loading') return <PageLoading label="Loading item…" />

  const item = items.find((entry) => entry.id === id)
  if (!item) {
    return (
      <EmptyState
        icon={PackageSearch}
        title="Item not found"
        description="This item may have been deleted, so there is nothing to edit."
        action={
          <Link href="/home" className={cn(buttonVariants(), 'h-11 rounded-xl px-5 text-[15px] font-bold')}>
            Back to Home
          </Link>
        }
      />
    )
  }

  return (
    <div className="fade-up mx-auto flex w-full max-w-2xl flex-col gap-4">
      <Link
        href={`/items/${item.id}`}
        className="inline-flex w-fit items-center gap-1.5 text-sm font-bold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to item
      </Link>

      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground text-balance sm:text-3xl">Edit item</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          Update the photo, room or spot for <span className="font-bold text-foreground">{item.name}</span>.
        </p>
      </header>

      <ItemForm item={item} />
    </div>
  )
}
