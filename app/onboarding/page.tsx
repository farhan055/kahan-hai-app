import type { Metadata } from 'next'
import { OnboardingFlow } from '@/components/onboarding/onboarding-flow'

export const metadata: Metadata = {
  title: 'How Kahan Hai? works',
  description: 'Dhoondhna choro, Kahan Hai se poucho! See how Kahan Hai? keeps every household item easy to find.',
}

export default function OnboardingPage() {
  return <OnboardingFlow />
}
