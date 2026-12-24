'use client'

import { useEffect } from 'react'

const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000

export function ServiceWorkerRegister() {
  useEffect(() => {
    // Registered in production builds only: the dev server rewrites chunks in place,
    // which would make a cache-first chunk strategy serve stale code in preview.
    if (process.env.NODE_ENV !== 'production') return
    if (!('serviceWorker' in navigator)) return

    const container = navigator.serviceWorker
    const hadController = Boolean(container.controller)
    let reloading = false
    let registration: ServiceWorkerRegistration | null = null
    let lastUpdateCheck = 0

    const onControllerChange = () => {
      if (!hadController || reloading) return
      reloading = true
      window.location.reload()
    }

    const checkForUpdate = () => {
      if (!registration) return
      const now = Date.now()
      if (now - lastUpdateCheck < UPDATE_CHECK_INTERVAL_MS) return
      lastUpdateCheck = now
      void registration.update().catch(() => {})
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkForUpdate()
    }

    const register = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((registered) => {
          registration = registered
          lastUpdateCheck = Date.now()
          void registered.update().catch(() => {})
        })
        .catch((error) => console.warn('[v0] service worker registration failed', error))
    }

    container.addEventListener('controllerchange', onControllerChange)
    document.addEventListener('visibilitychange', onVisibilityChange)

    if (document.readyState === 'complete') {
      register()
    } else {
      window.addEventListener('load', register)
    }

    return () => {
      window.removeEventListener('load', register)
      container.removeEventListener('controllerchange', onControllerChange)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return null
}
