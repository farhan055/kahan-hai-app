import { OnboardingFlow } from '@/components/onboarding/onboarding-flow'
import { publicPageMetadata } from '@/lib/seo'

export const metadata = publicPageMetadata(
  'How Kahan Hai? works',
  'Dhoondhna choro. KAHAN HAI SE POUCHO! See how Kahan Hai? keeps every household item easy to find.',
  '/onboarding',
)

export default function OnboardingPage() {
  return <OnboardingFlow />
}
