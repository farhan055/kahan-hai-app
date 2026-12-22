import type { Metadata } from 'next'
import Link from 'next/link'
import { BrandLockup } from '@/components/brand/brand-lockup'

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className="screen-enter flex min-h-dvh flex-col items-center justify-center bg-background px-5 py-12 text-center">
      <BrandLockup size="lg" />

      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-foreground text-balance sm:text-3xl">
        Yeh page kahin aur chala gaya
      </h1>
      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
        The page you were looking for doesn&apos;t exist. Head back to Kahan Hai? and search for your cheezein instead.
      </p>

      <Link
        href="/home"
        className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-primary px-6 text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary-strong"
      >
        Back to home
      </Link>
    </main>
  )
}
