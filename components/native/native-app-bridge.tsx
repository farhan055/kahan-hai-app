
'use client'

import { useEffect, useRef } from 'react'
import { useAndroidPushRegistration } from './use-android-push-registration'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'
import { usePathname, useRouter } from 'next/navigation'
import { safeNextPath } from '@/lib/auth/redirect-url'

const AUTH_SCHEME = 'com.kahanhai.app:'
const CHANNEL_ID = 'kahanhai_updates'
const AUTH_CALLBACK_QUERY = ['code', 'error', 'error_code', 'error_description', 'type', 'next']

function forwardAuthCallback(rawUrl: string) {
  try {
    const incoming = new URL(rawUrl)
    if (
      incoming.protocol !== AUTH_SCHEME ||
      incoming.hostname !== 'auth' ||
      incoming.pathname !== '/callback'
    ) {
      return false
    }

    const callback = new URL('/auth/callback', window.location.origin)
    for (const key of AUTH_CALLBACK_QUERY) {
      const value = incoming.searchParams.get(key)
      if (value) callback.searchParams.set(key, value)
    }
    window.location.replace(callback.toString())
    return true
  } catch {
    return false
  }
}

function forwardEmailVerification(rawUrl: string) {
  try {
    const incoming = new URL(rawUrl)
    if (
      incoming.protocol !== AUTH_SCHEME ||
      incoming.hostname !== 'auth' ||
      incoming.pathname !== '/verified'
    ) {
      return false
    }

    window.location.replace(
      new URL('/auth/login?verified=success', window.location.origin).toString(),
    )
    return true
  } catch {
    return false
  }
}

function forwardPasswordReset(rawUrl: string) {
  try {
    const incoming = new URL(rawUrl)
    if (
      incoming.protocol !== AUTH_SCHEME ||
      incoming.hostname !== 'auth' ||
      incoming.pathname !== '/reset-password'
    ) {
      return false
    }

    window.location.replace(
      new URL('/auth/reset-password', window.location.origin).toString(),
    )
    return true
  } catch {
    return false
  }
}

function handleAuthDeepLink(rawUrl: string) {
  return (
    forwardAuthCallback(rawUrl) ||
    forwardEmailVerification(rawUrl) ||
    forwardPasswordReset(rawUrl)
  )
}

function openNotificationPath(value: unknown, router: ReturnType<typeof useRouter>) {
  if (typeof value !== 'string') return
  const path = safeNextPath(value)
  if (path) router.push(path)
}

export function NativeAppBridge() {
  useAndroidPushRegistration()

  const pathname = usePathname()
  const router = useRouter()
  const pathnameRef = useRef(pathname)

  useEffect(() => {
    pathnameRef.current = pathname
  }, [pathname])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    let disposed = false
    const cleanup: Array<() => void> = []

    const retain = (handle: Promise<{ remove: () => Promise<void> }>) => {
      void handle.then((listener) => {
        if (disposed) void listener.remove()
        else cleanup.push(() => void listener.remove())
      })
    }

    retain(
      App.addListener('appUrlOpen', ({ url }) => {
        handleAuthDeepLink(url)
      }),
    )

    retain(
      App.addListener('backButton', ({ canGoBack }) => {
        if (canGoBack) {
          router.back()
        } else if (pathnameRef.current !== '/home') {
          router.replace('/home')
        } else {
          void App.minimizeApp()
        }
      }),
    )

    retain(
      PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
        openNotificationPath(notification.data?.path, router)
      }),
    )

    void App.getLaunchUrl().then((launch) => {
      if (!disposed && launch?.url) handleAuthDeepLink(launch.url)
    })

    if (Capacitor.getPlatform() === 'android') {
      void PushNotifications.createChannel({
        id: CHANNEL_ID,
        name: 'Kahan Hai? alerts',
        description: 'Optional household and account notifications.',
        importance: 4,
        sound: 'default',
        vibration: true,
      }).catch(() => undefined)
    }

    const handleExternalLink = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      const anchor = event.target.closest('a[href]')
      if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute('download')) return

      let destination: URL
      try {
        destination = new URL(anchor.href)
      } catch {
        return
      }

      if (!['https:', 'http:'].includes(destination.protocol)) return
      if (destination.origin === window.location.origin && anchor.target !== '_blank') return

      event.preventDefault()
      void Browser.open({ url: destination.toString() }).catch(() => {
        window.location.assign(destination.toString())
      })
    }

    document.addEventListener('click', handleExternalLink)

    return () => {
      disposed = true
      document.removeEventListener('click', handleExternalLink)
      cleanup.forEach((remove) => remove())
    }
  }, [router])

  return null
}
