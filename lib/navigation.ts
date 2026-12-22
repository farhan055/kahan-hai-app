import { Compass, Heart, House, Menu, type LucideIcon } from 'lucide-react'

export type NavItem = {
  id: 'home' | 'explore' | 'favourites' | 'more'
  label: string
  icon: LucideIcon
  href?: string
  available: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: House, href: '/home', available: true },
  { id: 'explore', label: 'Explore', icon: Compass, available: false },
  { id: 'favourites', label: 'Favourites', icon: Heart, available: false },
  { id: 'more', label: 'More', icon: Menu, available: false },
]
