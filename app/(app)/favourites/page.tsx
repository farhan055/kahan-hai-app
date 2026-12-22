import type { Metadata } from 'next'
import { FavouritesView } from '@/components/items/favourites-view'

export const metadata: Metadata = {
  title: 'Favourites',
  description: 'Your favourite saved items, pinned for quick access.',
}

export default function FavouritesPage() {
  return <FavouritesView />
}
