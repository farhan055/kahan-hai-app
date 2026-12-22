import Image from 'next/image'
import { Heart, SearchX } from 'lucide-react'
import { Card } from '@/components/ui/card'
import type { SampleItem } from '@/lib/sample-data'

type RecentlyAddedProps = {
  items: SampleItem[]
  query: string
}

export function RecentlyAdded({ items, query }: RecentlyAddedProps) {
  const term = query.trim()

  return (
    <section aria-labelledby="recent-title">
      <div className="flex items-center justify-between gap-4">
        <h2 id="recent-title" className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
          Recently Added
        </h2>
        <button
          type="button"
          disabled
          className="text-sm font-semibold text-primary disabled:opacity-60"
        >
          View All
          <span className="sr-only"> (coming soon)</span>
        </button>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {term ? `${items.length} ${items.length === 1 ? 'item matches' : 'items match'} your search.` : ''}
      </p>

      {items.length > 0 ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:gap-4">
          {items.map((item) => (
            <li key={item.id} className="flex">
              <Card className="flex w-full items-center gap-3 p-3 sm:p-3.5">
                <Image
                  src={item.image}
                  alt=""
                  width={64}
                  height={64}
                  className="size-14 shrink-0 rounded-xl bg-muted object-cover sm:size-16"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold text-foreground">{item.name}</p>
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">
                    {item.category} &bull; {item.room}
                  </p>
                </div>
                {item.favourite ? (
                  <span className="mr-1 shrink-0 text-primary">
                    <Heart className="size-5 fill-primary" aria-hidden />
                    <span className="sr-only">Favourite</span>
                  </span>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-border bg-muted/60 px-6 py-10 text-center">
          <SearchX className="size-8 text-primary" aria-hidden />
          <p className="mt-3 text-[15px] font-bold text-foreground">
            No items match &ldquo;{term}&rdquo;
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Try a different name, room or category.</p>
        </div>
      )}
    </section>
  )
}
