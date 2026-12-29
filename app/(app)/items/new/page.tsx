
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { ItemForm } from '@/components/items/item-form'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Add item',
  description: 'Save a new item with a photo, room and exact storage location.',
}

const isNativeAndroid =
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

export default function NewItemPage() {
  return (
    <div
      className={cn(
        'fade-up mx-auto flex w-full max-w-2xl flex-col gap-4',
        isNativeAndroid && 'gap-5',
      )}
    >
      <Link
        href="/home"
        className={cn(
          'inline-flex w-fit items-center gap-1.5 rounded-lg text-sm font-bold text-primary hover:underline',
          isNativeAndroid && 'min-h-10 gap-2 text-[14px]',
        )}
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to Home
      </Link>

      <header>
        <h1
          className={cn(
            'text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl',
            isNativeAndroid && 'text-[25px] leading-tight',
          )}
        >
          Add a new item
        </h1>

        <p
          className={cn(
            'mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]',
            isNativeAndroid && 'mt-2 text-[13px] leading-5',
          )}
        >
          Save it once, find it in seconds. Only the name is required.
        </p>
      </header>

      <ItemForm />
    </div>
  )
}
