'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Lock, LogIn, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { markGuestMode } from '@/lib/auth/guest'

export function WelcomeScreen() {
  const router = useRouter()

  function continueAsGuest() {
    markGuestMode()
    router.replace('/home')
  }

  return (
    <main className="screen-enter flex min-h-dvh flex-col items-center bg-background px-5 py-8 sm:justify-center sm:px-8">
      <div className="flex w-full max-w-md flex-1 flex-col items-center justify-center text-center sm:flex-none">
        <Image
          src="/images/mascot-mark.webp"
          alt=""
          width={720}
          height={418}
          priority
          className="brand-fade h-auto w-60 sm:w-64"
        />

        <h1 className="mt-2 text-[2.5rem] font-extrabold leading-none tracking-tight text-primary sm:text-5xl">
          Kahan Hai?
        </h1>

        <p className="mt-5 leading-snug">
          <span className="block text-base font-semibold text-foreground/75">Dhoondhna choro</span>
          <span className="mt-1 block text-[0.9375rem] font-extrabold uppercase tracking-[0.06em] text-primary">
            Kahan Hai Se Poucho!
          </span>
        </p>

        <div className="mt-8 flex w-full flex-col gap-3">
          <Button
            type="button"
            onClick={continueAsGuest}
            className="h-12 w-full rounded-xl px-5 text-[15px] font-bold"
          >
            Continue Without Account
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/auth/login')}
            className="h-12 w-full rounded-xl border-border bg-card px-5 text-[15px] font-bold text-foreground hover:bg-muted"
          >
            <LogIn className="size-[18px]" aria-hidden />
            Login (Optional)
          </Button>
        </div>

        <div className="mt-5 flex flex-col items-center gap-3 text-sm">
          <p className="text-muted-foreground">
            New here?{' '}
            <Link href="/auth/sign-up" className="font-bold text-primary hover:underline">
              Create an account
            </Link>
          </p>
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
          >
            <Sparkles className="size-4" aria-hidden />
            See how Kahan Hai? works
          </Link>
        </div>

        <p className="mt-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Lock className="size-4 shrink-0" aria-hidden />
          Guest mode keeps your data on this device
        </p>
      </div>
    </main>
  )
}
