import { Suspense } from 'react'
import type { Metadata } from 'next'
import { SearchView } from '@/components/search/search-view'
import { PageLoading } from '@/components/ui/page-loading'

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search your saved items by name, room, category or exact spot.',
}

export default function SearchPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <SearchView />
    </Suspense>
  )
}
