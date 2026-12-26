'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowRight, UserPlus } from 'lucide-react'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { SiteFooter } from '@/components/brand/site-footer'
import { LanguageToggle } from '@/components/i18n/language-toggle'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type OnboardingStep = {
  id: string
  title: string
  description: string
  image: string
  imageAlt: string
  width: number
  height: number
  visualClassName: string
}

const TAGLINE = 'Dhoondhna choro, Kahan Hai se poucho!'

const STEPS: OnboardingStep[] = [
  {
    id: 'remember',
    title: 'Apni cheezon ko hamesha yaad rakhein',
    description: 'Ghar ki har cheez ab ek jagah. Tasalli se dhoondhein, bina tension.',
    image: '/images/logo-full.webp',
    imageAlt: 'Kahan Hai? logo — a thinking house mascot holding a magnifying glass above the Kahan Hai? wordmark',
    width: 1000,
    height: 1000,
    visualClassName: 'max-w-[272px] sm:max-w-[330px] lg:max-w-[430px]',
  },
  {
    id: 'save',
    title: 'Photo lein, details add karein',
    description: 'Item ki photo, room, location aur category ke sath save karein.',
    image: '/images/onboarding-photo.webp',
    imageAlt: 'A phone showing a saved house character, surrounded by camera, document and clothing cards',
    width: 900,
    height: 900,
    visualClassName: 'max-w-[272px] sm:max-w-[320px] lg:max-w-[420px]',
  },
  {
    id: 'search',
    title: 'Instantly search karein',
    description: 'Jis cheez ki talash ho, bas naam likhein. Kahan rakhi hai, foran pata chalega.',
    image: '/images/onboarding-search.webp',
    imageAlt: 'A pastel blue house with a large blue magnifying glass in front of it',
    width: 900,
    height: 900,
    visualClassName: 'max-w-[280px] sm:max-w-[330px] lg:max-w-[430px]',
  },
]

export function OnboardingFlow() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const current = STEPS[step]
  const isLastStep = step === STEPS.length - 1

  const goToLogin = () => {
    router.replace('/auth/login')
  }

  const goNext = () => {
    if (isLastStep) {
      goToLogin()
      return
    }
    setStep((value) => Math.min(STEPS.length - 1, value + 1))
  }

  const goBack = () => setStep((value) => Math.max(0, value - 1))

  return (
    <main className="screen-enter flex min-h-dvh flex-col bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pb-6 pt-5 sm:px-8 sm:pb-8 lg:px-12 lg:pt-8">
        <header className="flex items-center justify-between gap-3">
          <BrandLockup size="sm" taglineClassName="hidden lg:block" className="min-w-0" nameClassName="whitespace-nowrap" />
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <LanguageToggle />
            <span
              dir="ltr"
              className="shrink-0 whitespace-nowrap rounded-full border border-border bg-card px-2.5 py-1 text-xs font-extrabold tabular-nums text-muted-foreground shadow-soft"
              aria-hidden
            >
              {step + 1} / {STEPS.length}
            </span>
          </div>
        </header>

        <div className="flex flex-1 flex-col lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
          <div
            key={`visual-${current.id}`}
            className={cn(
              'step-enter order-1 mx-auto mt-6 w-full sm:mt-10 lg:order-none lg:mt-0',
              current.visualClassName,
            )}
          >
            <Image
              src={current.image}
              alt={current.imageAlt}
              width={current.width}
              height={current.height}
              priority={step === 0}
              className="h-auto w-full"
            />
          </div>

          <section
            aria-labelledby="onboarding-title"
            className="order-2 mt-4 flex flex-1 flex-col items-center text-center lg:mt-0 lg:items-start lg:text-left"
          >
            <p role="status" className="sr-only">
              {`Step ${step + 1} of ${STEPS.length}: ${current.title}`}
            </p>

            <div key={`copy-${current.id}`} className="step-enter">
              <p className="text-[13px] font-extrabold uppercase tracking-[0.08em] text-primary sm:text-sm">
                {TAGLINE}
              </p>
              <h1
                id="onboarding-title"
                className="mt-2 max-w-md text-[1.75rem] font-extrabold leading-tight tracking-tight text-foreground text-balance sm:text-4xl lg:text-[2.5rem]"
              >
                {current.title}
              </h1>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground sm:text-base">
                {current.description}
              </p>
            </div>

            <div className="mt-auto flex w-full flex-col items-center pt-8 lg:max-w-md lg:items-start lg:pt-9">
              <div className="flex w-full items-center justify-between gap-3 lg:max-w-md">
                <ol aria-label="Onboarding progress" className="flex items-center gap-2">
                  {STEPS.map((item, index) => (
                    <li
                      key={item.id}
                      aria-current={index === step ? 'step' : undefined}
                      className={cn(
                        'h-2 rounded-full transition-[width,background-color] duration-300',
                        index === step ? 'w-6 bg-primary' : 'w-2 bg-primary/20',
                      )}
                    >
                      <span className="sr-only">{`Step ${index + 1}: ${item.title}`}</span>
                    </li>
                  ))}
                </ol>
                {isLastStep ? null : (
                  <button
                    type="button"
                    onClick={goToLogin}
                    className="rounded-lg px-2 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    Skip
                  </button>
                )}
              </div>

              <div className="mt-6 flex w-full gap-3">
                {step > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={goBack}
                    className="h-12 flex-1 rounded-xl border-border bg-card px-4 text-[15px] font-bold text-foreground hover:bg-muted"
                  >
                    Back
                  </Button>
                ) : null}
                <Button
                  type="button"
                  onClick={goNext}
                  className="h-12 flex-1 rounded-xl px-5 text-[15px] font-bold"
                >
                  {isLastStep ? 'Get Started' : 'Next'}
                  {isLastStep ? null : <ArrowRight className="size-4.5" aria-hidden />}
                </Button>
              </div>

              {isLastStep ? (
                <p className="mt-4 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground lg:justify-start">
                  <UserPlus className="size-4 shrink-0" aria-hidden />
                  New to Kahan Hai?{' '}
                  <Link href="/auth/sign-up" className="font-bold text-primary hover:underline">
                    Create an account
                  </Link>
                </p>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      <SiteFooter className="mt-auto" />
    </main>
  )
}
