import type { Metadata } from 'next'
import { RoomsView } from '@/components/rooms/rooms-view'

export const metadata: Metadata = {
  title: 'Rooms & locations',
  description: 'Manage the rooms and spot types you use to describe where items are kept.',
}

export default function RoomsPage() {
  return <RoomsView />
}
