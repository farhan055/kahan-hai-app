'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Bell,
  ChevronDown,
  LifeBuoy,
  LogOut,
  Settings,
  SlidersHorizontal,
  UserPlus,
  UserRound,
} from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { useAppData } from '@/components/providers/app-data-provider'
import { clearGuestMode } from '@/lib/auth/guest'
import { initialsOf } from '@/lib/items'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

const MENU_ITEM_CLASSES =
  'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15'

export function ProfileMenu() {
  const { mode, user, profile } = useAppData()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const isNativeAndroid =
    Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

  useEffect(() => {
    if (!open) return

    const handlePointer = (event: MouseEvent | TouchEvent) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('touchstart', handlePointer)
    document.addEventListener('keydown', handleKey)

    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('touchstart', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const isGuest = mode === 'guest'
  const first = profile.firstName || user?.firstName || ''
  const last = profile.lastName || user?.lastName || ''
  const fullName = [first, last].filter(Boolean).join(' ')
  const emailInitial = user?.email?.trim().charAt(0).toUpperCase() ?? ''
  const initials = isGuest ? '' : initialsOf(first, last) || emailInitial
  const displayName = fullName || (isGuest ? 'Guest' : 'Your account')

  const avatarClasses = cn(
    'grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ring-2 ring-card',
    isGuest
      ? 'border border-primary/20 bg-secondary text-primary'
      : 'bg-primary text-primary-foreground',
  )

  async function handleExit() {
    setBusy(true)

    if (mode === 'cloud') {
      try {
        await createClient().auth.signOut()
      } catch (error) {
        console.error('[v0] sign out failed', error)
      }
    }

    clearGuestMode()
    setOpen(false)
    router.replace('/')
    router.refresh()
  }

  function renderAvatar() {
    if (isGuest) {
      return (
        <UserRound
          className="size-[18px]"
          strokeWidth={2.2}
          aria-hidden
        />
      )
    }

    if (initials) return <span aria-hidden>{initials}</span>

    return <UserRound className="size-4" aria-hidden />
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        id="account-menu-button"
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="account-menu"
        className={cn(
          'flex items-center gap-2 rounded-full border border-border bg-card py-1 ps-1 pe-2 shadow-soft transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
          isNativeAndroid && 'gap-1.5 pe-1.5',
        )}
      >
        <span
          className={cn(
            avatarClasses,
            isNativeAndroid && 'size-10',
          )}
          aria-hidden
        >
          {renderAvatar()}
        </span>

        <span className="hidden text-start sm:block">
          <span className="block max-w-36 truncate text-sm font-bold leading-tight text-foreground">
            {displayName}
          </span>

          <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {isGuest ? 'Guest mode' : 'Signed in'}
          </span>
        </span>

        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-muted-foreground transition-transform',
            open && 'rotate-180',
            isNativeAndroid && 'size-[18px]',
          )}
          aria-hidden
        />

        <span className="sr-only">
          Account menu
          {isGuest ? ' — guest mode' : fullName ? ` — ${fullName}` : ''}
        </span>
      </button>

      {open ? (
        <div
          id="account-menu"
          role="menu"
          aria-label="Account"
          className={cn(
            'absolute end-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card p-2 shadow-card',
            isNativeAndroid &&
              'max-h-[min(75dvh,600px)] w-[min(340px,calc(100vw-2rem))] overflow-y-auto rounded-[22px] p-3 shadow-xl',
          )}
        >
          <div
            className={cn(
              'flex items-center gap-3 rounded-xl bg-muted/70 px-3 py-3',
              isNativeAndroid && 'rounded-2xl px-3.5 py-4',
            )}
          >
            <span
              className={cn(
                avatarClasses,
                'size-10',
                isNativeAndroid && 'size-11',
              )}
              aria-hidden
            >
              {renderAvatar()}
            </span>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground">
                {displayName}
              </p>

              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {isGuest
                  ? 'Items saved on this device only'
                  : user?.email}
              </p>
            </div>
          </div>

          <p className="px-3 pb-1 pt-3 text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">
            Account
          </p>

          <Link
            href="/settings#profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={cn(
              MENU_ITEM_CLASSES,
              isNativeAndroid && 'min-h-11 px-3.5',
            )}
          >
            <Settings className="size-4 text-muted-foreground" aria-hidden />
            Account settings
          </Link>

          <Link
            href="/settings#preferences"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={cn(
              MENU_ITEM_CLASSES,
              isNativeAndroid && 'min-h-11 px-3.5',
            )}
          >
            <SlidersHorizontal
              className="size-4 text-muted-foreground"
              aria-hidden
            />
            Preferences
          </Link>

          {!isGuest ? (
            <Link
              href="/notifications"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={cn(
                MENU_ITEM_CLASSES,
                isNativeAndroid && 'min-h-11 px-3.5',
              )}
            >
              <Bell className="size-4 text-muted-foreground" aria-hidden />
              Email notifications
            </Link>
          ) : null}

          <Link
            href="/contact"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={cn(
              MENU_ITEM_CLASSES,
              isNativeAndroid && 'min-h-11 px-3.5',
            )}
          >
            <LifeBuoy className="size-4 text-muted-foreground" aria-hidden />
            Contact &amp; support
          </Link>

          {isGuest ? (
            <Link
              href="/auth/sign-up"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={cn(
                MENU_ITEM_CLASSES,
                isNativeAndroid && 'min-h-11 px-3.5',
              )}
            >
              <UserPlus
                className="size-4 text-muted-foreground"
                aria-hidden
              />
              Create account to sync
            </Link>
          ) : null}

          <div role="separator" className="my-1.5 h-px bg-border" />

          <button
            type="button"
            role="menuitem"
            onClick={() => void handleExit()}
            disabled={busy}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-destructive/15 disabled:opacity-60',
              isNativeAndroid && 'min-h-11 px-3.5',
            )}
          >
            <LogOut className="size-4" aria-hidden />
            {busy
              ? 'Please wait…'
              : isGuest
                ? 'Exit guest mode'
                : 'Log out'}
          </button>

          <div role="separator" className="my-1.5 h-px bg-border" />

          <div className="flex flex-wrap items-center justify-center gap-1 px-2 pb-0.5 pt-0.5">
            <Link
              href="/privacy-policy"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="rounded-md px-1.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary hover:underline"
            >
              Privacy Policy
            </Link>

            <span aria-hidden className="text-border">
              ·
            </span>

            <Link
              href="/terms-of-service"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="rounded-md px-1.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary hover:underline"
            >
              Terms of Service
            </Link>

            <span aria-hidden className="text-border">
              ·
            </span>

            <Link
              href="/contact"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="rounded-md px-1.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary hover:underline"
            >
              Contact
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  )
}
