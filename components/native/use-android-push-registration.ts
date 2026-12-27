'use client'

import { useEffect } from 'react'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'
import { createClient } from '@/lib/supabase/client'

const PREFERENCES_ENDPOINT = '/api/account/notifications'
const TOKEN_REGISTRATION_ENDPOINT = '/api/account/push-token'

type NotificationPreferencesResponse = {
  preferences?: {
    productUpdates?: unknown
    policyUpdates?: unknown
    termsUpdates?: unknown
  }
}

function hasEnabledNotificationPreference(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const preferences = (value as NotificationPreferencesResponse).preferences
  return Boolean(
    preferences &&
      (preferences.productUpdates === true ||
        preferences.policyUpdates === true ||
        preferences.termsUpdates === true),
  )
}

export function useAndroidPushRegistration() {
  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return

    let disposed = false
    let authGeneration = 0
    let activeUserId: string | null = null
    let registrationInFlightForUserId: string | null = null
    let fcmRegistrationRequested = false
    let currentFcmToken: string | null = null
    let submittedToken: { userId: string; value: string } | null = null
    let tokenInFlight: { userId: string; value: string } | null = null
    let authSubscription: { unsubscribe: () => void } | null = null
    const listeners: Array<{ remove: () => Promise<void> }> = []

    const isCurrentSession = (userId: string, generation: number) =>
      !disposed && activeUserId === userId && authGeneration === generation

    const preferencesAllowPush = async (userId: string, generation: number) => {
      const response = await fetch(PREFERENCES_ENDPOINT, {
        credentials: 'same-origin',
        cache: 'no-store',
      })
      if (!response.ok || !isCurrentSession(userId, generation)) return false

      const preferences = (await response.json().catch(() => null)) as unknown
      return hasEnabledNotificationPreference(preferences) && isCurrentSession(userId, generation)
    }

    const sendTokenToBackend = async (token: string, userId: string, generation: number) => {
      if (!token || !isCurrentSession(userId, generation)) return
      if (submittedToken?.userId === userId && submittedToken.value === token) return
      if (tokenInFlight?.userId === userId && tokenInFlight.value === token) return

      tokenInFlight = { userId, value: token }
      try {
        const response = await fetch(TOKEN_REGISTRATION_ENDPOINT, {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, platform: 'android' }),
        })

        if (response.ok && isCurrentSession(userId, generation)) {
          submittedToken = { userId, value: token }
        } else if (!response.ok) {
          console.warn(`[v0] Android push-token endpoint returned ${response.status}.`)
        }
      } catch {
        console.warn('[v0] Android push token could not be sent to the app backend.')
      } finally {
        if (tokenInFlight?.userId === userId && tokenInFlight.value === token) {
          tokenInFlight = null
        }
      }
    }

    const registerForUser = async (userId: string, generation: number) => {
      if (!isCurrentSession(userId, generation) || registrationInFlightForUserId === userId) {
        return
      }

      registrationInFlightForUserId = userId
      try {
        if (!(await preferencesAllowPush(userId, generation))) return

        let permission = await PushNotifications.checkPermissions()
        if (!isCurrentSession(userId, generation)) return

        if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
          permission = await PushNotifications.requestPermissions()
        }
        if (permission.receive !== 'granted' || !isCurrentSession(userId, generation)) return

        if (currentFcmToken) {
          await sendTokenToBackend(currentFcmToken, userId, generation)
        }
        if (!isCurrentSession(userId, generation)) return

        if (!fcmRegistrationRequested) {
          fcmRegistrationRequested = true
          try {
            await PushNotifications.register()
          } catch {
            fcmRegistrationRequested = false
            throw new Error('Native push registration failed.')
          }
        }
      } catch {
        if (isCurrentSession(userId, generation)) {
          console.warn('[v0] Android push registration could not be started.')
        }
      } finally {
        if (registrationInFlightForUserId === userId) registrationInFlightForUserId = null
      }
    }

    const registrationListener = PushNotifications.addListener('registration', ({ value }) => {
      currentFcmToken = value
      const userId = activeUserId
      if (!userId) return

      const generation = authGeneration
      void preferencesAllowPush(userId, generation)
        .then((allowed) => {
          if (allowed) void sendTokenToBackend(value, userId, generation)
        })
        .catch(() => undefined)
    })
    const registrationErrorListener = PushNotifications.addListener('registrationError', () => {
      fcmRegistrationRequested = false
      console.warn('[v0] Android push registration failed.')
    })

    void Promise.all([registrationListener, registrationErrorListener])
      .then(([registrationHandle, errorHandle]) => {
        if (disposed) {
          void registrationHandle.remove()
          void errorHandle.remove()
          return
        }

        listeners.push(registrationHandle, errorHandle)
        authSubscription = createClient().auth.onAuthStateChange(
          (_event: unknown, session: { user: { id: string } } | null) => {
          const nextUserId = session?.user.id ?? null
          if (nextUserId !== activeUserId) {
            authGeneration += 1
            activeUserId = nextUserId
            submittedToken = null
            tokenInFlight = null
          }

          if (nextUserId) {
            const generation = authGeneration
            queueMicrotask(() => void registerForUser(nextUserId, generation))
          }
        }).data.subscription
      })
      .catch(() => {
        if (!disposed) console.warn('[v0] Android push listeners could not be initialized.')
      })

    const appStateListener = App.addListener('appStateChange', ({ isActive }) => {
      if (isActive && activeUserId) {
        void registerForUser(activeUserId, authGeneration)
      }
    })
    void appStateListener.then((handle) => {
      if (disposed) void handle.remove()
      else listeners.push(handle)
    })

    return () => {
      disposed = true
      authGeneration += 1
      authSubscription?.unsubscribe()
      listeners.forEach((listener) => void listener.remove())
    }
  }, [])
}
