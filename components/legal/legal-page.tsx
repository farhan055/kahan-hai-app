import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight, ChevronDown, FileText, ShieldCheck, type LucideIcon } from 'lucide-react'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { SiteFooter } from '@/components/brand/site-footer'
import { LanguageToggle } from '@/components/i18n/language-toggle'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type LegalSection = {
  id: string
  title: string
  icon: LucideIcon
  body: ReactNode
}

type LegalPageProps = {
  kind: 'privacy' | 'terms'
  eyebrow: string
  title: string
  description: string
  updated: string
  note: string
  sections: LegalSection[]
}

export function LegalPage({ kind, eyebrow, title, description, updated, note, sections }: LegalPageProps) {
  const other =
    kind === 'privacy'
      ? {
          href: '/terms-of-service',
          label: 'Terms of Service',
          blurb: 'The practical rules for using Kahan Hai?.',
        }
      : {
          href: '/privacy-policy',
          label: 'Privacy Policy',
          blurb: 'How guest and account information is stored and handled.',
        }

  const tocLinks = (
    <ol className="mt-3 flex flex-col gap-0.5">
      {sections.map((section, index) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold leading-snug text-muted-foreground transition-colors hover:bg-secondary hover:text-primary"
          >
            <span className="w-4 shrink-0 text-right text-[11px] font-bold tabular-nums text-primary/70">
              {index + 1}.
            </span>
            <span>{section.title}</span>
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <BrandLockup href="/" size="sm" tagline={false} />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <nav aria-label="Legal documents" className="hidden items-center gap-1 sm:flex">
              <Link
                href="/privacy-policy"
                aria-current={kind === 'privacy' ? 'page' : undefined}
                className={cn(
                  'rounded-full px-3.5 py-2 text-sm font-bold transition-colors',
                  kind === 'privacy'
                    ? 'bg-secondary text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                Privacy
              </Link>
              <Link
                href="/terms-of-service"
                aria-current={kind === 'terms' ? 'page' : undefined}
                className={cn(
                  'rounded-full px-3.5 py-2 text-sm font-bold transition-colors',
                  kind === 'terms'
                    ? 'bg-secondary text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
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
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-8 px-5 pb-10 pt-8 sm:px-8 sm:pb-14 sm:pt-12 md:grid-cols-[minmax(0,1fr)_240px] lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-12">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-card px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary shadow-soft">
                <ShieldCheck className="size-3.5" aria-hidden />
                {eyebrow}
              </p>
              <h1 className="mt-4 text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground text-balance sm:text-5xl">
                {title}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {description}
              </p>
              <p className="mt-5 inline-flex items-center gap-2 rounded-xl border border-border bg-card/80 px-3.5 py-2 text-sm font-semibold text-foreground/85">
                <FileText className="size-4 shrink-0 text-primary" aria-hidden />
                Last updated: {updated}
              </p>
            </div>

            <div className="relative mx-auto w-full max-w-[240px] md:max-w-none">
              <div className="rounded-[2rem] border border-white/80 bg-card p-4 shadow-card ring-1 ring-primary/10">
                <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-primary/10">
                  <Image
                    src="/images/logo-full.webp"
                    alt="Kahan Hai? Thinking House mascot holding a magnifying glass"
                    width={1000}
                    height={1000}
                    priority
                    className="block h-auto w-full object-contain"
                  />
                </div>
                <p className="mt-3 text-center text-xs font-semibold leading-relaxed text-muted-foreground">
                  Thinking House — helping you remember where everything lives.
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10">
          <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
            <details className="group rounded-2xl border border-border bg-card p-4 shadow-soft lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg text-sm font-bold text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15">
                On this page
                <ChevronDown
                  className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              {tocLinks}
            </details>

            <nav aria-label="On this page" className="hidden rounded-2xl border border-border bg-card p-4 shadow-soft lg:block">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">
                On this page
              </p>
              {tocLinks}
            </nav>

            <div className="hidden rounded-2xl border border-primary/15 bg-secondary p-4 lg:block">
              <p className="flex items-center gap-2 text-sm font-bold text-foreground">
                <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
                Plain-language note
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{note}</p>
            </div>
          </aside>

          <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
            {sections.map((section, index) => {
              const Icon = section.icon
              return (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7"
                >
                  <div className="flex items-start gap-3.5">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary/80">
                        Section {index + 1}
                      </p>
                      <h2 className="mt-0.5 text-lg font-extrabold leading-snug tracking-tight text-foreground text-balance sm:text-xl">
                        {section.title}
                      </h2>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col gap-3 text-[15px] leading-relaxed text-muted-foreground [&_a]:font-bold [&_a]:text-primary [&_a:hover]:underline [&_li]:pl-0.5 [&_strong]:font-bold [&_strong]:text-foreground [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5">
                    {section.body}
                  </div>
                </section>
              )
            })}

            <div className="mt-2 flex flex-col gap-4 rounded-3xl border border-primary/15 bg-gradient-to-br from-secondary via-card to-card p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">Also read</p>
                <p className="mt-1 text-lg font-extrabold tracking-tight text-foreground">{other.label}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{other.blurb}</p>
              </div>
              <Link
                href={other.href}
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'h-11 shrink-0 rounded-xl border-border bg-card px-5 text-sm font-bold text-foreground hover:bg-muted',
                )}
              >
                Read {other.label}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>

            <p className="rounded-2xl border border-border bg-muted/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground lg:hidden">
              <strong className="font-bold text-foreground">Plain-language note:</strong> {note}
            </p>
            <p className="px-1 text-xs leading-relaxed text-muted-foreground">
              This document describes how Kahan Hai? is currently built. It is written in plain language and is not
              legal advice.
            </p>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
