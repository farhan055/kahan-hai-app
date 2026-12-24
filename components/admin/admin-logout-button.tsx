'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function AdminLogoutButton() {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function handleLogout() {
    if (pending) return
    setPending(true)
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' })
    } catch {
      // The cookie is cleared server-side; navigate to login regardless.
    }
    router.replace('/admin/login')
    router.refresh()
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => void handleLogout()}
      disabled={pending}
      className="h-11 rounded-xl border-border bg-card px-4 font-bold text-foreground hover:bg-muted"
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LogOut className="size-4" aria-hidden />}
      {pending ? 'Signing out…' : 'Sign out of admin console'}
    </Button>
  )
}
