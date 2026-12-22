import type { Metadata } from 'next'
import { WelcomeScreen } from '@/components/welcome/welcome-screen'

export const metadata: Metadata = {
  title: 'Welcome',
  description: 'Start using Kahan Hai? without an account — your things stay on your device.',
}

export default function WelcomePage() {
  return <WelcomeScreen />
}
