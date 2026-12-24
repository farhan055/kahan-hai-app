'use client'

import { useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { AdMob } from '@capacitor-community/admob'
import { Capacitor } from '@capacitor/core'
import { SettingsCard } from '@/components/settings/settings-card'
import { Button } from '@/components/ui/button'

export function NativeAdPrivacyControls() {
  const [optionsRequired, setOptionsRequired] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return

    let active = true
    void AdMob.requestConsentInfo()
      .then((consent) => {
        if (active) setOptionsRequired(String(consent.privacyOptionsRequirementStatus) === 'REQUIRED')
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [])

  if (Capacitor.getPlatform() !== 'android' || !optionsRequired) return null

  async function openPrivacyOptions() {
    if (pending) return
    setPending(true)
    setMessage(null)

    try {
      await AdMob.showPrivacyOptionsForm()
      setMessage('Your advertising privacy choices have been updated.')
    } catch {
      setMessage('Privacy choices could not be opened. Please try again later.')
    } finally {
      setPending(false)
    }
  }

  return (
    <SettingsCard
      id="advertising-privacy"
      icon={ShieldCheck}
      title="Advertising privacy choices"
      description="Review or change the choices used by Google Mobile Ads on this Android device."
    >
      <Button
        type="button"
        variant="outline"
        onClick={() => void openPrivacyOptions()}
        disabled={pending}
        className="h-11 rounded-2xl border-border bg-card px-5 font-bold text-foreground hover:bg-muted"
      >
        {pending ? 'Opening choices…' : 'Manage advertising privacy'}
      </Button>
      {message ? <p role="status" className="mt-3 text-sm leading-relaxed text-muted-foreground">{message}</p> : null}
    </SettingsCard>
  )
}
