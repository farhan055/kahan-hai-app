import { Plus } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { CATEGORIES } from '@/lib/categories'

export function CategoryGrid() {
  return (
    <section aria-labelledby="categories-title">
      <div className="flex items-end justify-between gap-4">
        <h2 id="categories-title" className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
          Categories
        </h2>
      </div>

      <ul className="mt-4 grid grid-cols-3 gap-2 min-[360px]:grid-cols-4 sm:gap-3 lg:grid-cols-4 xl:grid-cols-8">
        {CATEGORIES.map((category) => {
          const Icon = category.icon

          return (
            <li key={category.id} className="flex">
              <Card className="flex h-full w-full flex-col items-center px-1.5 py-3 text-center sm:px-2 sm:py-4">
                <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary sm:size-12">
                  <Icon className="size-5 sm:size-6" aria-hidden />
                </span>
                <span className="mt-2 text-xs font-bold leading-tight text-foreground sm:text-sm">
                  {category.label}
                </span>
                <span className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">
                  {category.count} items
                </span>
              </Card>
            </li>
          )
        })}

        <li className="flex">
          <button
            type="button"
            disabled
            className="flex h-full w-full flex-col items-center rounded-2xl border border-dashed border-primary/35 bg-secondary/60 px-1.5 py-3 text-center sm:px-2 sm:py-4"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground sm:size-12">
              <Plus className="size-5 sm:size-6" aria-hidden />
            </span>
            <span className="mt-2 text-xs font-bold leading-tight text-foreground sm:text-sm">Add</span>
            <span className="sr-only"> item (coming soon)</span>
          </button>
        </li>
      </ul>
    </section>
  )
}
