
'use client'

import Link from 'next/link'
import { Plus, Shapes } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { Card } from '@/components/ui/card'
import { useAppData } from '@/components/providers/app-data-provider'
import { iconForCategory } from '@/lib/categories'

export function CategoryGrid() {
  const { categories, items } = useAppData()
  const isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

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
        <h2
          id="categories-title"
          className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl"
        >
          Categories
        </h2>
        <Link href="/categories" className="text-sm font-bold text-primary hover:underline">
          Manage
        </Link>
      </div>

      <ul
        className={
          isNativeAndroid
            ? 'mt-4 grid grid-cols-2 gap-3'
            : 'mt-4 grid grid-cols-3 gap-2 min-[360px]:grid-cols-4 sm:gap-3 lg:grid-cols-4 xl:grid-cols-8'
        }
      >
        {categories.map((category) => {
          const Icon = iconForCategory(category.name)
          const count = counts.get(category.id) ?? 0

          return (
            <li key={category.id} className="flex min-w-0">
              <Link
                href={`/search?category=${category.id}`}
                className="block h-full w-full rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
              >
                <Card
                  className={
                    isNativeAndroid
                      ? 'flex min-h-[142px] h-full w-full flex-col items-center justify-center px-3 py-4 text-center transition-colors hover:border-primary/40 hover:bg-secondary/50'
                      : 'flex h-full w-full flex-col items-center px-1.5 py-3 text-center transition-colors hover:border-primary/40 hover:bg-secondary/50 sm:px-2 sm:py-4'
                  }
                >
                  <span
                    className={
                      isNativeAndroid
                        ? 'grid size-12 place-items-center rounded-2xl bg-secondary text-primary'
                        : 'grid size-10 place-items-center rounded-xl bg-secondary text-primary sm:size-12'
                    }
                  >
                    <Icon
                      className={isNativeAndroid ? 'size-6' : 'size-5 sm:size-6'}
                      aria-hidden
                    />
                  </span>

                  <span
                    className={
                      isNativeAndroid
                        ? 'mt-3 line-clamp-2 text-sm font-bold leading-snug text-foreground'
                        : 'mt-2 line-clamp-2 text-xs font-bold leading-tight text-foreground sm:text-sm'
                    }
                  >
                    {category.name}
                  </span>

                  <span className="mt-1 text-xs text-muted-foreground">
                    {count} {count === 1 ? 'item' : 'items'}
                  </span>
                </Card>
              </Link>
            </li>
          )
        })}

        {uncategorised > 0 ? (
          <li className="flex min-w-0">
            <Link
              href="/search?category=uncategorised"
              className="block h-full w-full rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              <Card
                className={
                  isNativeAndroid
                    ? 'flex min-h-[142px] h-full w-full flex-col items-center justify-center px-3 py-4 text-center transition-colors hover:border-primary/40 hover:bg-secondary/50'
                    : 'flex h-full w-full flex-col items-center px-1.5 py-3 text-center transition-colors hover:border-primary/40 hover:bg-secondary/50 sm:px-2 sm:py-4'
                }
              >
                <span
                  className={
                    isNativeAndroid
                      ? 'grid size-12 place-items-center rounded-2xl bg-secondary text-primary'
                      : 'grid size-10 place-items-center rounded-xl bg-secondary text-primary sm:size-12'
                  }
                >
                  <Shapes className={isNativeAndroid ? 'size-6' : 'size-5 sm:size-6'} aria-hidden />
                </span>

                <span
                  className={
                    isNativeAndroid
                      ? 'mt-3 line-clamp-2 text-sm font-bold leading-snug text-foreground'
                      : 'mt-2 line-clamp-2 text-xs font-bold leading-tight text-foreground sm:text-sm'
                  }
                >
                  Uncategorised
                </span>

                <span className="mt-1 text-xs text-muted-foreground">
                  {uncategorised} {uncategorised === 1 ? 'item' : 'items'}
                </span>
              </Card>
            </Link>
          </li>
        ) : null}

        <li className="flex min-w-0">
          <Link
            href="/categories"
            className={
              isNativeAndroid
                ? 'flex min-h-[142px] h-full w-full flex-col items-center justify-center rounded-2xl border border-dashed border-primary/35 bg-secondary/60 px-3 py-4 text-center outline-none transition-colors hover:bg-secondary focus-visible:ring-4 focus-visible:ring-primary/25'
                : 'flex h-full w-full flex-col items-center rounded-2xl border border-dashed border-primary/35 bg-secondary/60 px-1.5 py-3 text-center outline-none transition-colors hover:bg-secondary focus-visible:ring-4 focus-visible:ring-primary/25 sm:px-2 sm:py-4'
            }
          >
            <span
              className={
                isNativeAndroid
                  ? 'grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground'
                  : 'grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground sm:size-12'
              }
            >
              <Plus className={isNativeAndroid ? 'size-6' : 'size-5 sm:size-6'} aria-hidden />
            </span>

            <span
              className={
                isNativeAndroid
                  ? 'mt-3 text-sm font-bold leading-snug text-foreground'
                  : 'mt-2 text-xs font-bold leading-tight text-foreground sm:text-sm'
              }
            >
              Add category
            </span>
          </Link>
        </li>
      </ul>
    </section>
  )
}
