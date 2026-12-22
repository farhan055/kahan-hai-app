import type { Metadata } from 'next'
import Image from 'next/image'
import { OfflineRetry } from '@/components/pwa/offline-retry'

export const metadata: Metadata = {
  title: 'You are offline',
  description: 'Kahan Hai? keeps working offline for items already saved on this device.',
}

export default function OfflinePage() {
  return (
    <main className="screen-enter flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-10 text-center">
      <span className="size-24 overflow-hidden rounded-3xl bg-secondary ring-1 ring-primary/10">
        <Image
          src="/images/mascot-square.webp"
          alt=""
          width={520}
          height={520}
          className="size-full object-cover"
        />
      </span>

      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
        You&apos;re offline
      </h1>
      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
        Kahan Hai? keeps working for anything already saved on this device. Reconnect to sync changes and load new
        pages.
      </p>

      <OfflineRetry />
    </main>
  )
}
