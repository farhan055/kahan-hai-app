import Link from 'next/link'
import { Plus } from 'lucide-react'
import { NAV_ITEMS, type NavItem } from '@/lib/navigation'

function TabButton({ item }: { item: NavItem }) {
  const Icon = item.icon

  if (item.available && item.href) {
    return (
      <Link
        href={item.href}
        aria-current="page"
        className="flex h-14 flex-1 flex-col items-center justify-center gap-1 text-primary"
      >
        <Icon className="size-[22px]" aria-hidden />
        <span className="text-xs font-bold">{item.label}</span>
      </Link>
    )
  }

  return (
    <button
      type="button"
      disabled
      className="flex h-14 flex-1 flex-col items-center justify-center gap-1 text-muted-foreground"
    >
      <Icon className="size-[22px]" aria-hidden />
      <span className="text-xs font-semibold">{item.label}</span>
      <span className="sr-only"> (coming soon)</span>
    </button>
  )
}

export function BottomTabBar() {
  const leftTabs = NAV_ITEMS.slice(0, 2)
  const rightTabs = NAV_ITEMS.slice(2)

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 shadow-[0_-10px_30px_-16px_rgb(16_35_75/0.35)] backdrop-blur md:hidden"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
    >
      <ul className="mx-auto flex w-full max-w-md items-end px-2 pt-2">
        {leftTabs.map((item) => (
          <li key={item.id} className="flex flex-1">
            <TabButton item={item} />
          </li>
        ))}

        <li className="flex w-16 justify-center">
          <button
            type="button"
            disabled
            aria-label="Add item (coming soon)"
            className="-mt-7 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-float ring-4 ring-background"
          >
            <Plus className="size-6" aria-hidden />
          </button>
        </li>

        {rightTabs.map((item) => (
          <li key={item.id} className="flex flex-1">
            <TabButton item={item} />
          </li>
        ))}
      </ul>
    </nav>
  )
}
