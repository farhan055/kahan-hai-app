import type { ReactNode } from 'react'
import Image from 'next/image'
import { Camera, CloudOff, ShieldCheck } from 'lucide-react'
import { BrandLockup } from '@/components/brand/brand-lockup'

type AuthShellProps = {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

const HIGHLIGHTS = [
  { icon: Camera, text: 'Save a photo, room and exact spot for every cheez.' },
  { icon: ShieldCheck, text: 'Your items are private to your account.' },
  { icon: CloudOff, text: 'Guest mode works fully on this device, even offline.' },
]

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="screen-enter relative min-h-dvh overflow-hidden bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-secondary via-secondary/70 to-transparent"
      />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 py-6 sm:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-center lg:gap-14 lg:py-10">
        <section className="hidden flex-col lg:flex">
          <BrandLockup href="/" />

          <div className="mt-12 max-w-lg">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary">Kahan Hai?</p>
            <h2 className="mt-3 text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground xl:text-[2.75rem]">
              Dhoondhna choro.
              <span className="mt-1 block text-primary">Kahan Hai se poucho!</span>
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
              Ghar ki har cheez ek jagah. Save karein, search karein, aur paayein — bas paanch second mein.
            </p>
          </div>

          <div className="relative mt-9 flex items-center gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary-strong p-6 shadow-float">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-14 size-48 rounded-full border-[18px] border-primary-foreground/10"
            />
            <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-background shadow-[0_16px_30px_-14px_rgb(4_22_92/0.55)] ring-4 ring-primary-foreground/20 xl:size-28">
              <Image
                src="/images/mascot-square.webp"
                alt=""
                width={520}
                height={520}
                priority
                className="size-full object-cover"
              />
            </div>
            <ul className="relative flex flex-col gap-2.5">
              {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-2.5 text-sm leading-snug text-primary-foreground">
                  <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="flex flex-1 flex-col lg:flex-none">
          <div className="lg:hidden">
            <BrandLockup href="/" />
          </div>

          <div className="mx-auto mt-8 flex w-full max-w-md flex-1 flex-col justify-center lg:mt-0">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground text-balance sm:text-[1.75rem]">
                {title}
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{subtitle}</p>
              <div className="mt-6">{children}</div>
            </div>

            {footer ? <div className="mt-5 mb-2 text-center text-sm text-muted-foreground">{footer}</div> : null}
          </div>
        </section>
      </div>
    </main>
  )
}
