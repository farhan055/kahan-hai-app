import type { ReactNode } from 'react'
import { Camera, CloudOff, ShieldCheck } from 'lucide-react'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { SiteFooter } from '@/components/brand/site-footer'
import { LanguageToggle } from '@/components/i18n/language-toggle'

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
    <main className="screen-enter relative flex min-h-dvh flex-col overflow-hidden bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-secondary via-secondary/70 to-transparent"
      />

      <div className="absolute end-4 top-4 z-20 sm:end-6 sm:top-6">
        <LanguageToggle />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 py-6 sm:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-center lg:gap-14 lg:py-10">
        <section className="hidden flex-col lg:flex">
          <BrandLockup href="/" />

          <div className="mt-12 max-w-lg">
            <h2 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground xl:text-[2.75rem]">
              Har cheez ki jagah,
              <span className="mt-1 block text-primary">paanch second mein.</span>
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
              Ghar ki har cheez ek jagah. Save karein, search karein, aur paayein — bas paanch second mein.
            </p>
          </div>

          <div className="relative mt-9 flex items-center gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary-strong p-6 shadow-float">
            <div
              aria-hidden
              className="pointer-events-none absolute -end-10 -top-14 size-48 rounded-full border-[18px] border-primary-foreground/10"
            />
            <ul className="relative flex flex-col gap-3">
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

      <SiteFooter className="mt-auto" />
    </main>
  )
}
