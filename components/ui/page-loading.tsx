
'use client'

import { Capacitor } from '@capacitor/core'
import { cn } from '@/lib/utils'

const isNativeAndroid =
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

export function PageLoading({
  label = 'Loading your cheezein…',
}: {
  label?: string
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col gap-4',
        isNativeAndroid && 'gap-5',
      )}
    >
      <span className="sr-only">{label}</span>

      <div
        className={cn(
          'h-8 w-56 animate-pulse rounded-xl bg-muted',
          isNativeAndroid && 'h-9 w-48 rounded-2xl',
        )}
      />

      <div
        className={cn(
          'h-12 w-full animate-pulse rounded-2xl bg-muted',
          isNativeAndroid && 'h-[54px] rounded-2xl',
        )}
      />

      <div
        className={cn(
          'grid gap-3 sm:grid-cols-2',
          isNativeAndroid && 'grid-cols-2 gap-3',
        )}
      >
        {[0, 1, 2, 3].map((key) => (
          <div
            key={key}
            className={cn(
              'h-24 animate-pulse rounded-2xl bg-muted',
              isNativeAndroid && 'h-[142px] rounded-[22px]',
            )}
          />
        ))}
      </div>

      <div
        className={cn(
          'h-32 animate-pulse rounded-2xl bg-muted',
          isNativeAndroid && 'h-[150px] rounded-[22px]',
        )}
      />
    </div>
  )
}
