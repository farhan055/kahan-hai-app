import type { Metadata } from 'next'
import { RecentView } from '@/components/items/recent-view'

export const metadata: Metadata = {
  title: 'Recently Added',
  description: 'All your saved items, newest first.',
}

export default function RecentPage() {
  return <RecentView />
}
