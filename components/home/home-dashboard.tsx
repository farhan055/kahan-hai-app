
'use client'

import Link from 'next/link'
import { Camera, MapPin, Plus, Search } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { CategoryGrid } from '@/components/home/category-grid'
import { HeroBanner } from '@/components/home/hero-banner'
import { SearchField } from '@/components/home/search-field'
import { ItemSection } from '@/components/items/item-section'
import { useAppData } from '@/components/providers/app-data-provider'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { PageLoading } from '@/components/ui/page-loading'
import { cn } from '@/lib/utils'

const isNativeAndroid =
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

const TIPS = [
  {
    icon: Camera,
    title: 'Snap a photo',
    text: 'Ek tasveer now beats ten minutes of hunting later.',
  },
  {
    icon: MapPin,
    title: 'Be specific',
    text: '“Bedroom — top shelf of the wardrobe” beats “somewhere”.',
  },
  {
    icon: Search,
    title: 'Just search',
    text: 'Type any name, room or category and find it in seconds.',
  },
]

export function HomeDashboard() {
  const { status, items, profile, mode, user } = useAppData()

  if (status === 'loading') return <PageLoading />

  const fullName = [
    profile.firstName || user?.firstName,
    profile.lastName || user?.lastName,
  ]
    .filter(Boolean)
    .join(' ')

  const favourites = items.filter((item) => item.isFavourite)
  const favouriteCount = favourites.length
  const recent = items.slice(0, 4)

  return (
    <div
      className={cn(
        'fade-up flex flex-col gap-7 md:gap-8',
        isNativeAndroid && 'gap-5',
      )}
    >
      <header
        className={cn(
          'flex flex-col gap-4',
          isNativeAndroid && 'gap-4',
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p
              className={cn(
                'text-sm font-bold text-primary',
                isNativeAndroid && 'text-[13px]',
              )}
            >
              {mode === 'guest' ? 'Guest mode' : 'Kahan Hai?'}
            </p>

            <h1
              className={cn(
                'mt-1 text-2xl font-extrabold leading-tight tracking-tight text-foreground text-balance sm:text-3xl',
                isNativeAndroid && 'mt-1 text-[23px] leading-[1.2]',
              )}
            >
              {fullName
                ? `Welcome back, ${fullName}`
                : 'Welcome to Kahan Hai?'}
            </h1>

            <p
              className={cn(
                'mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-[15px]',
                isNativeAndroid && 'mt-2 text-[13px] leading-5',
              )}
            >
              {items.length === 0
                ? 'Save your first cheez and never wonder where it went again.'
                : `${items.length} ${
                    items.length === 1 ? 'item' : 'items'
                  } saved · ${favouriteCount} favourite${
                    favouriteCount === 1 ? '' : 's'
                  }`}
            </p>
          </div>

          <Link
            href="/items/new"
            className={cn(
              buttonVariants(),
              'hidden h-11 shrink-0 rounded-xl px-5 text-[15px] font-bold sm:inline-flex',
            )}
          >
            <Plus className="size-5" aria-hidden />
            Add Item
          </Link>
        </div>

        <SearchField />
      </header>

      <HeroBanner />

      <CategoryGrid />

      {items.length === 0 ? (
        <EmptyState
          icon={Camera}
          title="No items saved yet"
          description="Start with something you always misplace — charger, passport, keys. Add a photo and the exact spot you keep it."
          action={
            <Link
              href="/items/new"
              className={cn(
                buttonVariants(),
                'h-11 rounded-xl px-5 text-[15px] font-bold',
              )}
            >
              <Plus className="size-5" aria-hidden />
              Add your first item
            </Link>
          }
        />
      ) : (
        <>
          <ItemSection
            id="recent"
            title="Recently Added"
            items={recent}
            viewAllHref="/recent"
            viewAllLabel="View All"
            showDate
          />

          {favourites.length > 0 ? (
            <ItemSection
              id="favourites"
              title="Favourites"
              items={favourites.slice(0, 4)}
              viewAllHref="/favourites"
              viewAllLabel="View All"
            />
          ) : null}
        </>
      )}

      <section
        aria-labelledby="tips-title"
        className={cn(isNativeAndroid && 'hidden')}
      >
        <h2
          id="tips-title"
          className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl"
        >
          Quick tips
        </h2>

        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {TIPS.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Card className="flex h-full items-start gap-3 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>

                <span>
                  <span className="block text-sm font-bold text-foreground">
                    {title}
                  </span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                    {text}
                  </span>
                </span>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
