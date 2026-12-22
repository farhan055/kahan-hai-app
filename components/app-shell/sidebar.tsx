import Link from 'next/link'
import { Plus } from 'lucide-react'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { Button } from '@/components/ui/button'
import { NAV_ITEMS } from '@/lib/navigation'
import { cn } from '@/lib/utils'

const NAV_ITEM_CLASSES =
  'flex h-11 w-full items-center justify-center gap-3 rounded-xl text-sm font-semibold transition-colors lg:justify-start lg:px-3.5'

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col border-r border-border bg-card px-3 py-5 md:flex lg:w-[268px] lg:px-5">
      <div className="flex items-center justify-center lg:justify-start">
        <BrandLockup href="/home" showWordmark={false} className="lg:hidden" />
        <BrandLockup href="/home" className="hidden lg:inline-flex" />
      </div>

      <nav aria-label="Primary" className="mt-8 flex flex-1 flex-col">
        <ul className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon

            if (item.available && item.href) {
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    aria-current="page"
                    className={cn(NAV_ITEM_CLASSES, 'bg-secondary text-primary')}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden />
                    <span className="sr-only lg:not-sr-only">{item.label}</span>
                  </Link>
                </li>
              )
            }

            return (
              <li key={item.id}>
                <button type="button" disabled className={cn(NAV_ITEM_CLASSES, 'text-muted-foreground')}>
                  <Icon className="size-5 shrink-0" aria-hidden />
                  <span className="sr-only lg:not-sr-only">{item.label}</span>
                  <span className="sr-only"> (coming soon)</span>
                  <span
                    aria-hidden
                    className="ml-auto hidden rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground lg:inline"
                  >
                    Soon
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="mt-6">
          <Button
            type="button"
            disabled
            className="h-11 w-full rounded-xl px-0 text-[15px] font-bold lg:px-4"
          >
            <Plus className="size-5" aria-hidden />
            <span className="sr-only lg:not-sr-only">Add Item</span>
            <span className="sr-only"> (coming soon)</span>
          </Button>
        </div>

        <div className="mt-auto hidden rounded-2xl bg-secondary p-4 lg:block">
          <p className="text-sm font-bold text-foreground">Quick tip</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Add a photo, room and location. Dhoondhna phir paanch second ka kaam.
          </p>
        </div>
      </nav>
    </aside>
  )
}
