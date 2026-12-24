'use client'

import { useCallback, useEffect, useState } from 'react'
import { BellRing, CheckCircle2, Info, Loader2, RefreshCw, Send, ShieldAlert } from 'lucide-react'
import { SettingsCard } from '@/components/settings/settings-card'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'

type BrowserPermission = 'unsupported' | 'default' | 'granted' | 'denied'

type CardMessage = { tone: 'success' | 'error' | 'info'; text: string } | null

function readPermission(): BrowserPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  if (!window.isSecureContext) return 'unsupported'
  const permission = Notification.permission
  if (permission === 'granted' || permission === 'denied') return permission
  return 'default'
}

async function showDeviceAlert(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return false

  const options: NotificationOptions = {
    body: 'Kahan Hai? can now show alerts on this device.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: 'kahan-hai-device-alerts',
  }

  try {
    const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
    if (registration?.active) {
      await registration.showNotification('Browser alerts are on', options)
      return true
    }
    if (registration) {
      const ready = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<undefined>((resolve) => window.setTimeout(() => resolve(undefined), 1500)),
      ])
      if (ready?.active) {
        await ready.showNotification('Browser alerts are on', options)
        return true
      }
    }
  } catch {
    // Fall through to the standard Notification constructor.
  }

  try {
    new Notification('Browser alerts are on', options)
    return true
  } catch {
    return false
  }
}

export function DeviceNotificationsCard() {
  const [permission, setPermission] = useState<BrowserPermission | null>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<CardMessage>(null)

  const refresh = useCallback(() => {
    setPermission(readPermission())
  }, [])

  useEffect(() => {
    refresh()
    const handleFocus = () => refresh()
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleFocus)
    return () => {
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleFocus)
    }
  }, [refresh])

  async function handleEnable() {
    if (pending) return
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported')
      return
    }

    setPending(true)
    setMessage(null)

    try {
      const result = await Notification.requestPermission()
      setPermission(result === 'granted' ? 'granted' : result === 'denied' ? 'denied' : 'default')

      if (result === 'granted') {
        const shown = await showDeviceAlert()
        setMessage({
          tone: 'success',
          text: shown
            ? 'Browser alerts are on for this device. You should see a confirmation alert now.'
            : 'Browser alerts are on for this device.',
        })
      } else if (result === 'denied') {
        setMessage({
          tone: 'error',
          text: 'Notifications were blocked. Your browser will not ask again until you allow them in this site’s settings.',
        })
      } else {
        setMessage({
          tone: 'info',
          text: 'No change — the permission prompt was dismissed. You can turn alerts on whenever you like.',
        })
      }
    } catch {
      setMessage({ tone: 'error', text: 'Could not ask your browser for notification permission. Please try again.' })
    }

    setPending(false)
  }

  async function handleTest() {
    if (pending) return
    setPending(true)
    setMessage(null)

    const shown = await showDeviceAlert()
    setMessage(
      shown
        ? { tone: 'success', text: 'Test alert sent. Check your notification area or the top of your screen.' }
        : {
            tone: 'error',
            text: 'That alert could not be shown. Make sure notifications are allowed for this site and your device is not in Do Not Disturb mode.',
          },
    )

    setPending(false)
  }

  function handleRecheck() {
    const next = readPermission()
    setPermission(next)
    if (next === 'granted') {
      setMessage({ tone: 'success', text: 'Notifications are allowed now. You can send a test alert.' })
    } else if (next === 'default') {
      setMessage({ tone: 'info', text: 'Your browser is ready to ask again. Turn alerts on above.' })
    } else if (next === 'denied') {
      setMessage({ tone: 'error', text: 'Notifications are still blocked for this site in your browser settings.' })
    } else {
      setMessage({ tone: 'info', text: 'Browser alerts are not supported on this device.' })
    }
  }

  return (
    <SettingsCard
      id="device-alerts"
      icon={BellRing}
      title="Browser alerts on this device"
      description="Optional alerts in this browser. Kahan Hai? never asks for notification permission on its own."
    >
      {permission === null ? (
        <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Checking this device…
        </div>
      ) : permission === 'unsupported' ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-muted/60 px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            This browser or device doesn&apos;t support browser alerts, or the page isn&apos;t on a secure connection.
            Email notifications above still work normally.
          </span>
        </div>
      ) : permission === 'default' ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Allow Kahan Hai? to show alerts in this browser on this device. Your browser will ask for permission only
            after you press the button below.
          </p>
          <Button
            type="button"
            onClick={() => void handleEnable()}
            disabled={pending}
            className="h-11 w-fit rounded-2xl px-5 font-bold"
          >
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <BellRing className="size-4" aria-hidden />}
            {pending ? 'Asking your browser…' : 'Turn on browser alerts'}
          </Button>
        </div>
      ) : permission === 'granted' ? (
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-2 text-sm font-bold text-primary-deep">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            Alerts are on for this device
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Kahan Hai? can show browser alerts here. To stop them, open this site&apos;s notification settings in your
            browser and choose Block.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleTest()}
            disabled={pending}
            className="h-11 w-fit rounded-2xl border-border bg-card px-5 font-bold text-foreground hover:bg-muted"
          >
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
            Send a test alert
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-[13px] leading-relaxed text-destructive">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-bold">Notifications are blocked in your browser</p>
              <p className="mt-0.5">To turn browser alerts back on:</p>
              <ol className="mt-1 flex list-decimal flex-col gap-0.5 pl-4">
                <li>Open this site&apos;s settings from the icon next to the address bar.</li>
                <li>Set Notifications to Allow.</li>
                <li>Come back here and choose Check again.</li>
              </ol>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleRecheck}
            className="h-11 w-fit rounded-2xl border-border bg-card px-5 font-bold text-foreground hover:bg-muted"
          >
            <RefreshCw className="size-4" aria-hidden />
            Check again
          </Button>
        </div>
      )}

      {message ? (
        <FormMessage tone={message.tone} className="mt-3">
          {message.text}
        </FormMessage>
      ) : null}
    </SettingsCard>
  )
}
