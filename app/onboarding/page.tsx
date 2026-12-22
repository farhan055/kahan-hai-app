import { OnboardingFlow } from '@/components/onboarding/onboarding-flow'
import { publicPageMetadata } from '@/lib/seo'

export const metadata = publicPageMetadata(
  'How Kahan Hai? works',
  'Dhoondhna choro, Kahan Hai se poucho! See how Kahan Hai? keeps every household item easy to find.',
  '/onboarding',
)

export default function OnboardingPage() {
  return <OnboardingFlow />
}
