
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { SyncCard } from '@/components/app-shell/sync-card'
import { buttonVariants } from '@/components/ui/button'
import { PRIMARY_NAV, isNavActive } from '@/lib/navigation'
import { cn } from '@/lib/utils'

const NAV_ITEM_CLASSES =
  'kh-nav-item flex h-11 w-full items-center justify-center gap-3 rounded-xl text-sm font-semibold transition-colors lg:justify-start lg:px-3.5'

export function Sidebar() {
  const pathname = usePathname()

  const isNativeAndroid =
    Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

  return (
    <aside
      className={cn(
        'kh-sidebar sticky top-0 hidden h-dvh max-h-dvh w-20 shrink-0 flex-col overflow-hidden border-r border-border bg-card px-3 py-5 md:flex lg:w-[272px] lg:px-5',
        isNativeAndroid && 'hidden',
      )}
    >
      <div className="flex shrink-0 flex-col items-center lg:items-start">
        <BrandLockup
          href="/home"
          variant="mark"
          className="lg:hidden"
          markClassName="kh-sidebar-mark"
        />

        <BrandLockup
          href="/home"
          size="lg"
          className="hidden lg:inline-flex"
          markClassName="kh-sidebar-mark"
          nameClassName="kh-sidebar-name"
          taglineClassName="kh-sidebar-tagline"
        />
      </div>

      <nav
        aria-label="Primary"
        className="kh-sidebar-nav mt-6 flex min-h-0 flex-1 flex-col"
      >
        <ul className="kh-nav-list flex shrink-0 flex-col gap-1.5">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon
            const active = isNavActive(pathname, item.href)

            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    NAV_ITEM_CLASSES,
                    active
                      ? 'bg-secondary text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon className="size-5 shrink-0" aria-hidden />
                  <span className="sr-only lg:not-sr-only">
                    {item.label}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="kh-add-wrap mt-5 shrink-0">
          <Link
            href="/items/new"
            className={cn(
              buttonVariants(),
              'kh-add-btn h-11 w-full rounded-xl px-0 text-[15px] font-bold lg:px-4',
            )}
          >
            <Plus className="size-5" aria-hidden />
            <span className="sr-only lg:not-sr-only">Add Item</span>
          </Link>
        </div>

        <div className="kh-sidebar-extras mt-auto hidden min-h-0 shrink-0 flex-col gap-3 pt-4 lg:flex">
          <div className="kh-tip rounded-2xl bg-muted p-4">
            <p className="kh-tip-title text-sm font-bold text-foreground">
              Quick tip
            </p>

            <p className="kh-tip-text mt-1 text-pretty text-[13px] leading-relaxed text-muted-foreground">
              Add a photo, room and exact spot. Dhoondhna phir paanch second ka kaam.
            </p>
          </div>

          <SyncCard />
        </div>
      </nav>
    </aside>
  )
}
