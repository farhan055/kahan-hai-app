import { Clock, Heart, House, LayoutGrid, Search, Settings, Warehouse, type LucideIcon } from 'lucide-react'

export type NavItem = {
  id: string
  href: string
  label: string
  icon: LucideIcon
}

export const PRIMARY_NAV: NavItem[] = [
  { id: 'home', href: '/home', label: 'Home', icon: House },
  { id: 'search', href: '/search', label: 'Search', icon: Search },
  { id: 'categories', href: '/categories', label: 'Categories', icon: LayoutGrid },
  { id: 'rooms', href: '/rooms', label: 'Rooms', icon: Warehouse },
  { id: 'favourites', href: '/favourites', label: 'Favourites', icon: Heart },
  { id: 'recent', href: '/recent', label: 'Recently Added', icon: Clock },
  { id: 'settings', href: '/settings', label: 'Settings', icon: Settings },
]

export const MORE_NAV: NavItem[] = PRIMARY_NAV.filter((item) =>
  ['categories', 'rooms', 'recent', 'settings'].includes(item.id),
)

export function isNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}
