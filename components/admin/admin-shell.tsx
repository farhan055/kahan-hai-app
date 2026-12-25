'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  BellRing,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { LanguageToggle } from '@/components/i18n/language-toggle'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', description: 'Snapshot and recent activity', icon: LayoutDashboard, exact: true },
  { href: '/admin/notifications', label: 'Email notifications', description: 'Publish updates and preview emails', icon: BellRing },
  { href: '/admin/delivery-log', label: 'Delivery log', description: 'Queue, sent and failed emails', icon: ScrollText },
  { href: '/admin/users', label: 'Users & items', description: 'Registered accounts and saved items', icon: Users },
  { href: '/admin/settings', label: 'Settings', description: 'Email accounts and admin access', icon: Settings },
] as const

function isActive(pathname: string, item: (typeof NAV_ITEMS)[number]): boolean {
  if ('exact' in item && item.exact) return pathname === item.href
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

type AdminShellProps = {
  adminEmail: string
  children: ReactNode
}

export function AdminShell({ adminEmail, children }: AdminShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setDrawerOpen(false)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [drawerOpen])

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' })
    } catch {
      // The cookie is cleared server-side; navigate to login regardless.
    }
    router.replace('/admin/login')
    router.refresh()
  }

  const sidebarContent = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandLockup href="/admin" variant="mark" markClassName="size-11 rounded-2xl" />
          <div className="min-w-0">
            <p className="text-base font-extrabold leading-tight tracking-tight text-foreground">Kahan Hai?</p>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-primary">
              <ShieldCheck className="size-3.5" aria-hidden />
              Admin console
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <nav aria-label="Admin console" className="mt-6 min-h-0 flex-1 overflow-y-auto">
        <p className="px-3 text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">Console</p>
        <ul className="mt-2 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = isActive(pathname, item)

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors',
                    active ? 'bg-secondary text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-xl',
                      active ? 'bg-card text-primary shadow-soft' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate">{item.label}</span>
                    <span className="mt-0.5 block truncate text-[11px] font-semibold text-muted-foreground">
                      {item.description}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="mt-4 flex shrink-0 flex-col gap-3 border-t border-border pt-4">
        <div className="flex items-center gap-3 rounded-2xl bg-muted px-3 py-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">
            {adminEmail.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-foreground">{adminEmail}</span>
            <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
              Administrator
            </span>
          </span>
        </div>

        <LanguageToggle className="justify-center self-start" />

        <Link
          href="/home"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-bold text-foreground hover:bg-muted"
        >
          <ExternalLink className="size-4" aria-hidden />
          Open Kahan Hai?
        </Link>

        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-60"
        >
          {loggingOut ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LogOut className="size-4" aria-hidden />}
          {loggingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-dvh bg-muted/40">
      <a
        href="#admin-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 border-r border-border bg-card px-4 py-5 lg:block">
        {sidebarContent}
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 h-full w-full bg-foreground/40 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="absolute inset-y-0 start-0 w-[min(20rem,88vw)] border-r border-border bg-card px-4 py-5 shadow-card"
          >
            {sidebarContent}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-label="Open navigation menu"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground hover:bg-muted"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <BrandLockup variant="mark" markClassName="size-9 rounded-xl" />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-foreground">Admin console</p>
            <p className="truncate text-[11px] font-semibold text-muted-foreground">{adminEmail}</p>
          </div>
          <LanguageToggle className="ml-auto" />
        </header>

        <main id="admin-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-10 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
