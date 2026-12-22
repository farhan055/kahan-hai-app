import type { CategoryId } from '@/lib/categories'

export type SampleItem = {
  id: string
  name: string
  categoryId: Exclude<CategoryId, 'all'>
  category: string
  room: string
  location: string
  image: string
  favourite: boolean
}

export const RECENT_ITEMS: SampleItem[] = [
  {
    id: 'laptop-charger',
    name: 'Laptop Charger',
    categoryId: 'electronics',
    category: 'Electronics',
    room: 'Bedroom',
    location: 'Top Drawer',
    image: '/images/items/laptop-charger.webp',
    favourite: true,
  },
  {
    id: 'winter-jacket',
    name: 'Winter Jacket',
    categoryId: 'clothes',
    category: 'Clothes',
    room: 'Wardrobe',
    location: 'Top Shelf',
    image: '/images/items/winter-jacket.webp',
    favourite: true,
  },
  {
    id: 'water-bottle',
    name: 'Water Bottle',
    categoryId: 'kitchen',
    category: 'Kitchen',
    room: 'Cabinet',
    location: 'Left Shelf',
    image: '/images/items/water-bottle.webp',
    favourite: false,
  },
  {
    id: 'running-shoes',
    name: 'Running Shoes',
    categoryId: 'clothes',
    category: 'Clothes',
    room: 'Wardrobe',
    location: 'Shoe Rack',
    image: '/images/items/running-shoes.webp',
    favourite: false,
  },
]

export function searchItems(items: SampleItem[], query: string): SampleItem[] {
  const term = query.trim().toLowerCase()
  if (!term) return items

  return items.filter((item) =>
    [item.name, item.category, item.room, item.location].some((field) =>
      field.toLowerCase().includes(term),
    ),
  )
}
