import type { Metadata } from 'next'
import { ItemDetails } from '@/components/items/item-details'

export const metadata: Metadata = {
  title: 'Item details',
  description: 'See the photo, room, location and notes for a saved item.',
}

export default async function ItemDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ItemDetails id={id} />
}
