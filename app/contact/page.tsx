import Link from 'next/link'
import { Clock, LifeBuoy, Mail, ShieldCheck } from 'lucide-react'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { SiteFooter } from '@/components/brand/site-footer'
import { ContactForm } from '@/components/contact/contact-form'
import { LanguageToggle } from '@/components/i18n/language-toggle'
import { buttonVariants } from '@/components/ui/button'
import { getSupportEmail } from '@/lib/email/config'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'
import { publicPageMetadata } from '@/lib/seo'

export const metadata = publicPageMetadata(
  'Contact & Support',
  'Questions, bug reports or feedback about Kahan Hai? Send our support team a message and keep a reference ID for follow-up.',
  '/contact',
)

export default async function ContactPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const metadata = (user?.user_metadata ?? {}) as { first_name?: unknown; last_name?: unknown }
  const defaultName =
    [metadata.first_name, metadata.last_name]
      .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
      .join(' ')
      .trim() || ''
  const defaultEmail = user?.email ?? ''
  const supportEmail = getSupportEmail()

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <BrandLockup href="/" size="sm" tagline={false} />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <nav aria-label="Site" className="hidden items-center gap-1 sm:flex">
              <Link
                href="/contact"
                aria-current="page"
                className="rounded-full bg-secondary px-3.5 py-2 text-sm font-bold text-primary"
              >
                Contact
              </Link>
              <Link
                href="/privacy-policy"
                className="rounded-full px-3.5 py-2 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                Privacy
              </Link>
              <Link
                href="/terms-of-service"
                className="rounded-full px-3.5 py-2 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                Terms
              </Link>
            </nav>
            <LanguageToggle />
            <Link href="/home" className={cn(buttonVariants(), 'h-10 rounded-xl px-4 text-sm font-bold')}>
              Open app
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-b from-secondary via-secondary/60 to-background">
          <div className="mx-auto grid w-full max-w-6xl items-start gap-8 px-5 pb-12 pt-8 sm:px-8 sm:pb-16 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-12">
            <div className="lg:sticky lg:top-28">
              <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-card px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary shadow-soft">
                <LifeBuoy className="size-3.5" aria-hidden />
                Contact &amp; Support
              </p>
              <h1 className="mt-4 text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground text-balance sm:text-5xl">
                Kahin phans gaye? Hum yahan hain.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Found a bug, have a question about your saved items, or just want to share feedback? Send us a message —
                we read every one and reply by email.
              </p>

              <dl className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                    <Mail className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-sm font-bold text-foreground">Prefer email?</dt>
                    <dd className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                      Write to us directly at{' '}
                      <a href={`mailto:${supportEmail}`} className="font-bold text-primary hover:underline">
                        {supportEmail}
                      </a>
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                    <Clock className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-sm font-bold text-foreground">Reply time</dt>
                    <dd className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                      Usually within 1–2 business days, Monday to Saturday.
                    </dd>
                  </div>
                </div>
              </dl>

              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-primary/15 bg-card/80 p-4">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Signed in? Your message is linked to your account, so you don&apos;t have to explain your setup again.
                  We never ask for your password. See our{' '}
                  <Link href="/privacy-policy" className="font-bold text-primary hover:underline">
                    Privacy Policy
                  </Link>{' '}
                  for how support messages are handled.
                </p>
              </div>
            </div>

            <section
              aria-labelledby="contact-form-title"
              className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-7"
            >
              <h2 id="contact-form-title" className="text-xl font-extrabold tracking-tight text-foreground">
                Send us a message
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Fields marked with <span className="font-bold text-destructive">*</span> are required. You&apos;ll get a
                reference ID as soon as your message is saved.
              </p>
              <div className="mt-5">
                <ContactForm defaultName={defaultName} defaultEmail={defaultEmail} supportEmail={supportEmail} />
              </div>
            </section>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
