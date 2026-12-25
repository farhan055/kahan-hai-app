import Link from 'next/link'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { LanguageToggle } from '@/components/i18n/language-toggle'
import { cn } from '@/lib/utils'

const TAGLINE = 'Dhoondhna choro, Kahan Hai se poucho!'

type SiteFooterProps = {
  variant?: 'page' | 'app'
  className?: string
}

function FooterLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="rounded-md px-1.5 py-1 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary hover:underline"
    >
      {children}
    </Link>
  )
}

export function SiteFooter({ variant = 'page', className }: SiteFooterProps) {
  const year = new Date().getFullYear()

  if (variant === 'app') {
    return (
      <footer
        className={cn(
          'mt-auto border-t border-border/70 bg-card/60 px-4 pb-24 pt-6 sm:px-6 md:pb-6 lg:px-10',
          className,
        )}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <div className="flex flex-col items-center gap-1 sm:items-start">
            <BrandLockup href="/home" size="sm" tagline={false} />
            <p className="text-xs font-semibold leading-relaxed text-primary">{TAGLINE}</p>
          </div>
          <div className="flex flex-col items-center gap-1.5 sm:items-end">
            <LanguageToggle />
            <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1">
              <FooterLink href="/privacy-policy">Privacy Policy</FooterLink>
              <span aria-hidden className="text-border">
                ·
              </span>
              <FooterLink href="/terms-of-service">Terms of Service</FooterLink>
              <span aria-hidden className="text-border">
                ·
              </span>
              <FooterLink href="/contact">Contact</FooterLink>
            </nav>
            <p className="text-xs leading-relaxed text-muted-foreground">
              © {year} Kahan Hai?. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    )
  }

  return (
    <footer className={cn('relative border-t border-border/70 bg-card', className)}>
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-4 px-5 py-6 text-center sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:text-left">
        <div className="flex flex-col items-center gap-1 lg:items-start">
          <BrandLockup href="/" size="sm" tagline={false} />
          <p className="text-xs font-semibold leading-relaxed text-primary">{TAGLINE}</p>
        </div>
        <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1">
          <FooterLink href="/privacy-policy">Privacy Policy</FooterLink>
          <span aria-hidden className="text-border">
            ·
          </span>
          <FooterLink href="/terms-of-service">Terms of Service</FooterLink>
          <span aria-hidden className="text-border">
            ·
          </span>
          <FooterLink href="/contact">Contact</FooterLink>
        </nav>
        <div className="flex flex-col items-center gap-2 lg:items-end">
          <LanguageToggle />
          <p className="text-xs leading-relaxed text-muted-foreground">
            © {year} Kahan Hai?. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
