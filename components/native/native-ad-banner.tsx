'use client'

import { useEffect } from 'react'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  MaxAdContentRating,
} from '@capacitor-community/admob'
import { usePathname } from 'next/navigation'

const ANDROID_TEST_BANNER_ID = 'ca-app-pub-3940256099942544/6300978111'
const SAFE_BROWSE_ROUTES = new Set(['/home', '/categories', '/rooms', '/favourites', '/recent', '/search'])
const MIN_BANNER_REQUEST_INTERVAL_MS = 60_000

let initialization: Promise<void> | null = null
let bannerWasRequested = false
let lastBannerRequestAt = 0

function isSafeBrowseRoute(pathname: string) {
  return SAFE_BROWSE_ROUTES.has(pathname)
}

function setBannerInset(height: number) {
  if (height > 0) {
    document.documentElement.style.setProperty('--native-banner-height', `${Math.ceil(height)}px`)
  } else {
    document.documentElement.style.removeProperty('--native-banner-height')
  }
}

async function initializeAdMob() {
  if (!initialization) {
    initialization = AdMob.initialize({
      initializeForTesting: process.env.NODE_ENV !== 'production',
      maxAdContentRating: MaxAdContentRating.General,
    }).catch((error) => {
      initialization = null
      throw error
    })
  }
  await initialization
}

async function requestConsent() {
  let consent = await AdMob.requestConsentInfo()
  if (consent.status === AdmobConsentStatus.REQUIRED && consent.isConsentFormAvailable) {
    consent = await AdMob.showConsentForm()
  }
  return consent
}

export function NativeAdBanner() {
  const pathname = usePathname()
  const eligible = isSafeBrowseRoute(pathname)

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return

    let disposed = false
    let failureListener: { remove: () => Promise<void> } | undefined
    let sizeListener: { remove: () => Promise<void> } | undefined
    let appStateListener: { remove: () => Promise<void> } | undefined

    const clearInset = () => setBannerInset(0)

    const measureBanner = async () => {
      try {
        const current = await AdMob.getBannerSize()
        const fallback = current.height > 0 ? current : await AdMob.getAdaptiveBannerSize()
        if (!disposed) setBannerInset(fallback.height)
      } catch {
        clearInset()
      }
    }

    const removeFailedBanner = () => {
      bannerWasRequested = false
      clearInset()
      void AdMob.removeBanner().catch(() => undefined)
    }

    void AdMob.addListener(BannerAdPluginEvents.FailedToLoad, removeFailedBanner).then((listener) => {
      if (disposed) void listener.remove()
      else failureListener = listener
    })

    void AdMob.addListener(BannerAdPluginEvents.SizeChanged, ({ height }) => {
      if (!disposed) setBannerInset(height)
    }).then((listener) => {
      if (disposed) void listener.remove()
      else sizeListener = listener
    })

    void App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        void AdMob.hideBanner().catch(() => undefined)
        clearInset()
      } else if (eligible && bannerWasRequested) {
        void AdMob.resumeBanner().then(measureBanner).catch(() => undefined)
      }
    }).then((listener) => {
      if (disposed) void listener.remove()
      else appStateListener = listener
    })

    if (!eligible) {
      if (bannerWasRequested) void AdMob.hideBanner().catch(() => undefined)
      clearInset()
    } else {
      void (async () => {
        try {
          const consent = await requestConsent()
          if (disposed || !consent.canRequestAds) return

          await initializeAdMob()
          if (disposed) return

          if (bannerWasRequested) {
            await AdMob.resumeBanner()
            await measureBanner()
            return
          }

          if (Date.now() - lastBannerRequestAt < MIN_BANNER_REQUEST_INTERVAL_MS) return
          lastBannerRequestAt = Date.now()

          bannerWasRequested = true
          await AdMob.showBanner({
            adId: ANDROID_TEST_BANNER_ID,
            adSize: BannerAdSize.ADAPTIVE_BANNER,
            position: BannerAdPosition.BOTTOM_CENTER,
            margin: 0,
            isTesting: true,
          })

          await measureBanner()
        } catch {
          removeFailedBanner()
        }
      })()
    }

    return () => {
      disposed = true
      clearInset()
      if (failureListener) void failureListener.remove()
      if (sizeListener) void sizeListener.remove()
      if (appStateListener) void appStateListener.remove()
      if (Capacitor.getPlatform() === 'android' && bannerWasRequested) {
        void AdMob.hideBanner().catch(() => undefined)
      }
    }
  }, [eligible])

  return null
}
