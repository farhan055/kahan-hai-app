
'use client'

import { ImageIcon } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { useAppData } from '@/components/providers/app-data-provider'
import type { ItemRecord } from '@/lib/types'
import { cn } from '@/lib/utils'

type ItemImageProps = {
  item: ItemRecord
  className?: string
  iconClassName?: string
}

const isNativeAndroid =
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

export function ItemImage({ item, className, iconClassName }: ItemImageProps) {
  const { getImageUrl, preferences } = useAppData()
  const src = preferences.showPhotos ? getImageUrl(item) : undefined

  return (
    <span
      className={cn(
        'relative grid shrink-0 place-items-center overflow-hidden bg-secondary text-primary',
        isNativeAndroid && 'bg-primary/10',
        className,
      )}
    >
      {src ? (
        // Photos are local data URLs or short-lived signed URLs, so a plain img is the right fit.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="absolute inset-0 size-full object-cover"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <ImageIcon
          className={cn(
            'size-5 opacity-70',
            isNativeAndroid && 'opacity-60',
            iconClassName,
          )}
          aria-hidden
        />
      )}
    </span>
  )
}
