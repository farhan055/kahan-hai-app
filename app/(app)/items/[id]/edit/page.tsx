import type { Metadata } from 'next'
import { ItemEditView } from '@/components/items/item-edit-view'

export const metadata: Metadata = {
  title: 'Edit item',
  description: 'Update the photo, room, location or notes for a saved item.',
}

export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ItemEditView id={id} />
}
