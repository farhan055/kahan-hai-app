'use client'

import { useMemo } from 'react'
import { type ManagedEntry, NameManager } from '@/components/manage/name-manager'
import { useAppData } from '@/components/providers/app-data-provider'
import { PageLoading } from '@/components/ui/page-loading'
import { iconForCategory } from '@/lib/categories'
import { LIMITS } from '@/lib/defaults'

export function CategoriesView() {
  const { status, items, categories, addCategory, deleteCategory } = useAppData()

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of items) {
      if (!item.categoryId) continue
      map.set(item.categoryId, (map.get(item.categoryId) ?? 0) + 1)
    }
    return map
  }, [items])

  if (status === 'loading') return <PageLoading />

  const entries: ManagedEntry[] = categories.map((category) => {
    const count = counts.get(category.id) ?? 0
    return {
      id: category.id,
      name: category.name,
      icon: iconForCategory(category.name),
      count,
      detail: `${count} ${count === 1 ? 'item' : 'items'}`,
    }
  })

  return (
    <div className="fade-up mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Categories</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          Group similar cheezein together so browsing and searching stay quick.
        </p>
      </header>

      <NameManager
        title="Your categories"
        description="New categories appear on your dashboard and in the Add Item form."
        addLabel="Add category"
        placeholder="e.g. Books, Sports, Travel…"
        maxLength={LIMITS.categoryName}
        entries={entries}
        emptyText="No categories yet. Add your first one above."
        onAdd={addCategory}
        onDelete={deleteCategory}
        deleteTitle={(entry) => `Delete "${entry.name}"?`}
        deleteDescription={(entry) =>
          entry.count > 0
            ? `${entry.count} ${entry.count === 1 ? 'item uses' : 'items use'} this category and will move to Uncategorised. Your items are not deleted.`
            : 'This category is empty. Deleting it cannot be undone.'
        }
      />
    </div>
  )
}
