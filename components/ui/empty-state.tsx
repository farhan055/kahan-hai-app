
'use client'

import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { cn } from '@/lib/utils'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  className?: string
}

const isNativeAndroid =
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center rounded-3xl border border-dashed border-border bg-muted/60 px-6 py-10 text-center',
        isNativeAndroid && 'rounded-[24px] px-5 py-8',
        className,
      )}
    >
      <span
        className={cn(
          'grid size-14 place-items-center rounded-2xl bg-secondary text-primary',
          isNativeAndroid && 'size-16 rounded-[20px]',
        )}
      >
        <Icon
          className={cn(
            'size-7',
            isNativeAndroid && 'size-8',
          )}
          aria-hidden
        />
      </span>

      <h3
        className={cn(
          'mt-4 text-lg font-extrabold tracking-tight text-foreground text-balance',
          isNativeAndroid && 'mt-4 text-[19px]',
        )}
      >
        {title}
      </h3>

      <p
        className={cn(
          'mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground',
          isNativeAndroid && 'mt-2 text-[13px] leading-5',
        )}
      >
        {description}
      </p>

      {action ? (
        <div className={cn('mt-5', isNativeAndroid && 'mt-6 w-full')}>
          {action}
        </div>
      ) : null}
    </div>
  )
}
