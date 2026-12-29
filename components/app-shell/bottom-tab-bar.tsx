
'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Ellipsis,
  Heart,
  House,
  Plus,
  Search,
  UserPlus,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { useAppData } from '@/components/providers/app-data-provider'
import { MORE_NAV, isNavActive } from '@/lib/navigation'
import { cn } from '@/lib/utils'

type Tab = {
  id: string
  href: string
  label: string
  icon: LucideIcon
}

const LEFT_TABS: Tab[] = [
  { id: 'home', href: '/home', label: 'Home', icon: House },
  { id: 'search', href: '/search', label: 'Search', icon: Search },
]

const RIGHT_TAB: Tab = {
  id: 'favourites',
  href: '/favourites',
  label: 'Favourites',
  icon: Heart,
}

function TabLink({
  tab,
  active,
  isNativeAndroid,
}: {
  tab: Tab
  active: boolean
  isNativeAndroid: boolean
}) {
  const Icon = tab.icon

  return (
    <Link
      href={tab.href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-14 flex-1 flex-col items-center justify-center gap-1',
        active ? 'text-primary' : 'text-muted-foreground',
        isNativeAndroid && 'h-[58px] gap-1.5',
      )}
    >
      <Icon
        className={cn(
          'size-[22px]',
          active && 'stroke-[2.4]',
          isNativeAndroid && 'size-[23px]',
        )}
        aria-hidden
      />

      <span
        className={cn(
          'text-xs',
          active ? 'font-bold' : 'font-semibold',
          isNativeAndroid && 'text-[11px]',
        )}
      >
        {tab.label}
      </span>
    </Link>
  )
}

export function BottomTabBar() {
  const pathname = usePathname()
  const { mode } = useAppData()
  const [moreOpen, setMoreOpen] = useState(false)

  const isNativeAndroid =
    Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

  useEffect(() => {
    setMoreOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!moreOpen) return

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false)
    }

    document.addEventListener('keydown', handleKey)

    return () => document.removeEventListener('keydown', handleKey)
  }, [moreOpen])

  return (
    <>
      <nav
        aria-label="Primary"
        className={cn(
          'fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 shadow-[0_-10px_30px_-16px_rgb(16_35_75/0.35)] backdrop-blur md:hidden',
          isNativeAndroid &&
            'border-border/80 bg-card/98 shadow-[0_-8px_28px_-18px_rgb(16_35_75/0.3)]',
        )}
        style={{
          bottom: 'var(--native-banner-height, 0px)',
          paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
        }}
      >
        <ul
          className={cn(
            'mx-auto flex w-full max-w-md items-end px-2 pt-2',
            isNativeAndroid && 'max-w-none px-3 pt-1.5',
          )}
        >
          {LEFT_TABS.map((tab) => (
            <li key={tab.id} className="flex flex-1">
              <TabLink
                tab={tab}
                active={isNavActive(pathname, tab.href)}
                isNativeAndroid={isNativeAndroid}
              />
            </li>
          ))}

          <li className="flex w-16 justify-center">
            <Link
              href="/items/new"
              aria-label="Add item"
              className={cn(
                '-mt-7 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-float ring-4 ring-background transition-colors hover:bg-primary-strong',
                isNativeAndroid && 'size-[58px] -mt-7 shadow-lg',
              )}
            >
              <Plus
                className={cn(
                  'size-6',
                  isNativeAndroid && 'size-[26px]',
                )}
                aria-hidden
              />
            </Link>
          </li>

          <li className="flex flex-1">
            <TabLink
              tab={RIGHT_TAB}
              active={isNavActive(pathname, RIGHT_TAB.href)}
              isNativeAndroid={isNativeAndroid}
            />
          </li>

          <li className="flex flex-1">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className={cn(
                'flex h-14 flex-1 flex-col items-center justify-center gap-1',
                moreOpen ||
                MORE_NAV.some((item) => isNavActive(pathname, item.href))
                  ? 'text-primary'
                  : 'text-muted-foreground',
                isNativeAndroid && 'h-[58px] gap-1.5',
              )}
            >
              <Ellipsis
                className={cn(
                  'size-[22px]',
                  isNativeAndroid && 'size-[23px]',
                )}
                aria-hidden
              />

              <span
                className={cn(
                  'text-xs font-semibold',
                  isNativeAndroid && 'text-[11px]',
                )}
              >
                More
              </span>
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            data-no-press
            aria-label="Close menu"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 bg-foreground/40 backdrop-blur-[2px]"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="More sections"
            className={cn(
              'absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-border bg-card px-4 pt-4 shadow-card',
              isNativeAndroid && 'rounded-t-[28px] px-5 pt-5',
            )}
            style={{
              paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))',
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <BrandLockup size="sm" tagline={false} />

              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>

            <ul className="mt-3 flex flex-col gap-1">
              {MORE_NAV.map((item) => {
                const Icon = item.icon
                const active = isNavActive(pathname, item.href)

                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setMoreOpen(false)}
                      className={cn(
                        'flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold',
                        active
                          ? 'bg-secondary text-primary'
                          : 'text-foreground hover:bg-muted',
                        isNativeAndroid && 'h-[52px] rounded-2xl px-4',
                      )}
                    >
                      <Icon className="size-5 shrink-0" aria-hidden />
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>

            {mode === 'guest' ? (
              <Link
                href="/auth/sign-up"
                onClick={() => setMoreOpen(false)}
                className={cn(
                  'mt-3 flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card text-[15px] font-bold text-foreground hover:bg-muted',
                  isNativeAndroid && 'h-[52px] rounded-2xl',
                )}
              >
                <UserPlus className="size-4" aria-hidden />
                Create account to back up
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  )
}
