import type { Metadata } from 'next'
import { OnboardingFlow } from '@/components/onboarding/onboarding-flow'

export const metadata: Metadata = {
  title: 'Welcome aboard',
  description: 'Learn how Kahan Hai? keeps every household item easy to find.',
}

export default function OnboardingPage() {
  return <OnboardingFlow />
}
