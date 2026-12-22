import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { ItemForm } from '@/components/items/item-form'

export const metadata: Metadata = {
  title: 'Add item',
  description: 'Save a new item with a photo, room and exact storage location.',
}

export default function NewItemPage() {
  return (
    <div className="fade-up mx-auto flex w-full max-w-2xl flex-col gap-4">
      <Link
        href="/home"
        className="inline-flex w-fit items-center gap-1.5 rounded-lg text-sm font-bold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to Home
      </Link>

      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Add a new item</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          Save it once, find it in seconds. Only the name is required.
        </p>
      </header>

      <ItemForm />
    </div>
  )
}
