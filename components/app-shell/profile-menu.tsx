'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronDown, LogOut, Settings, UserPlus, UserRound } from 'lucide-react'
import { useAppData } from '@/components/providers/app-data-provider'
import { clearGuestMode } from '@/lib/auth/guest'
import { initialsOf } from '@/lib/items'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

export function ProfileMenu() {
  const { mode, user, profile } = useAppData()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const handlePointer = (event: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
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

  const initials = initialsOf(profile.firstName, profile.lastName)
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ')
  const displayName = fullName || (mode === 'guest' ? 'Guest' : 'Your account')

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
    router.replace('/welcome')
    router.refresh()
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-2xl border border-border bg-card py-1 pl-1 pr-2 shadow-soft transition-colors hover:bg-muted"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-sm font-extrabold text-primary-foreground">
          {initials || <UserRound className="size-4" aria-hidden />}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block max-w-36 truncate text-sm font-bold leading-tight text-foreground">
            {displayName}
          </span>
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {mode === 'guest' ? 'Guest' : 'Signed in'}
          </span>
        </span>
        <ChevronDown
          className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
          aria-hidden
        />
        <span className="sr-only">Account menu</span>
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-border bg-card p-2 shadow-card"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-bold text-foreground">{displayName}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {mode === 'guest' ? 'Saved on this device only' : user?.email}
            </p>
          </div>
          <div className="my-1 h-px bg-border" />

          <Link
            href="/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted"
          >
            <Settings className="size-4 text-muted-foreground" aria-hidden />
            Settings
          </Link>

          {mode === 'guest' ? (
            <Link
              href="/auth/sign-up"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted"
            >
              <UserPlus className="size-4 text-muted-foreground" aria-hidden />
              Create account
            </Link>
          ) : null}

          <button
            type="button"
            role="menuitem"
            onClick={() => void handleExit()}
            disabled={busy}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-60"
          >
            <LogOut className="size-4" aria-hidden />
            {busy ? 'Please wait…' : mode === 'guest' ? 'Exit guest mode' : 'Log out'}
          </button>
        </div>
      ) : null}
    </div>
  )
}
