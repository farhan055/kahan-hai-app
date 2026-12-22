'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Notice = 'login' | 'backup' | null

export function WelcomeScreen() {
  const router = useRouter()
  const [notice, setNotice] = useState<Notice>(null)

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
            onClick={() => router.push('/home')}
            className="h-12 w-full rounded-xl px-5 text-[15px] font-bold"
          >
            Continue Without Account
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setNotice('login')}
            className="h-12 w-full rounded-xl border-border bg-card px-5 text-[15px] font-bold text-foreground hover:bg-muted"
          >
            Login (Optional)
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setNotice('backup')}
            className="h-11 w-full rounded-xl px-5 text-[15px] font-bold text-primary hover:bg-secondary"
          >
            Restore Backup
          </Button>
        </div>

        <div aria-live="polite" className="min-h-14 w-full pt-3">
          {notice === 'login' ? (
            <p className="rounded-xl bg-secondary px-4 py-2.5 text-sm leading-relaxed text-foreground/80">
              Login is part of the next step. Continue without an account to look around.
            </p>
          ) : null}
          {notice === 'backup' ? (
            <p className="rounded-xl bg-secondary px-4 py-2.5 text-sm leading-relaxed text-foreground/80">
              Backup &amp; restore is part of the next step. Nothing is saved yet.
            </p>
          ) : null}
        </div>

        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Lock className="size-4 shrink-0" aria-hidden />
          Your data stays on your device
        </p>
      </div>
    </main>
  )
}
