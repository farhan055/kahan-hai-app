import type { Metadata } from 'next'
import { CategoriesView } from '@/components/categories/categories-view'

export const metadata: Metadata = {
  title: 'Categories',
  description: 'Add or remove the categories you use to organise your items.',
}

export default function CategoriesPage() {
  return <CategoriesView />
}
