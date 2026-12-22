'use client'

import Link from 'next/link'
import { Plus, Shapes } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { useAppData } from '@/components/providers/app-data-provider'
import { iconForCategory } from '@/lib/categories'

export function CategoryGrid() {
  const { categories, items } = useAppData()

  const knownIds = new Set(categories.map((category) => category.id))
  const counts = new Map<string, number>()
  let uncategorised = 0

  for (const item of items) {
    if (item.categoryId && knownIds.has(item.categoryId)) {
      counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1)
    } else {
      uncategorised += 1
    }
  }

  return (
    <section aria-labelledby="categories-title">
      <div className="flex items-end justify-between gap-4">
        <h2 id="categories-title" className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
          Categories
        </h2>
        <Link href="/categories" className="text-sm font-bold text-primary hover:underline">
          Manage
        </Link>
      </div>

      <ul className="mt-4 grid grid-cols-3 gap-2 min-[360px]:grid-cols-4 sm:gap-3 lg:grid-cols-4 xl:grid-cols-8">
        {categories.map((category) => {
          const Icon = iconForCategory(category.name)
          const count = counts.get(category.id) ?? 0

          return (
            <li key={category.id} className="flex">
              <Link
                href={`/search?category=${category.id}`}
                className="block h-full w-full rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
              >
                <Card className="flex h-full w-full flex-col items-center px-1.5 py-3 text-center transition-colors hover:border-primary/40 hover:bg-secondary/50 sm:px-2 sm:py-4">
                  <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary sm:size-12">
                    <Icon className="size-5 sm:size-6" aria-hidden />
                  </span>
                  <span className="mt-2 line-clamp-2 text-xs font-bold leading-tight text-foreground sm:text-sm">
                    {category.name}
                  </span>
                  <span className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">
                    {count} {count === 1 ? 'item' : 'items'}
                  </span>
                </Card>
              </Link>
            </li>
          )
        })}

        {uncategorised > 0 ? (
          <li className="flex">
            <Link
              href="/search?category=uncategorised"
              className="block h-full w-full rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              <Card className="flex h-full w-full flex-col items-center px-1.5 py-3 text-center transition-colors hover:border-primary/40 hover:bg-secondary/50 sm:px-2 sm:py-4">
                <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary sm:size-12">
                  <Shapes className="size-5 sm:size-6" aria-hidden />
                </span>
                <span className="mt-2 line-clamp-2 text-xs font-bold leading-tight text-foreground sm:text-sm">
                  Uncategorised
                </span>
                <span className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">
                  {uncategorised} {uncategorised === 1 ? 'item' : 'items'}
                </span>
              </Card>
            </Link>
          </li>
        ) : null}

        <li className="flex">
          <Link
            href="/categories"
            className="flex h-full w-full flex-col items-center rounded-2xl border border-dashed border-primary/35 bg-secondary/60 px-1.5 py-3 text-center outline-none transition-colors hover:bg-secondary focus-visible:ring-4 focus-visible:ring-primary/25 sm:px-2 sm:py-4"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground sm:size-12">
              <Plus className="size-5 sm:size-6" aria-hidden />
            </span>
            <span className="mt-2 text-xs font-bold leading-tight text-foreground sm:text-sm">Add</span>
            <span className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">category</span>
          </Link>
        </li>
      </ul>
    </section>
  )
}
