'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import styles from './splash-screen.module.css'

const HOLD_MS = 2500
const EXIT_MS = 620

export function SplashScreen({ nextHref = '/welcome' }: { nextHref?: string }) {
  const router = useRouter()
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const holdMs = reduceMotion ? 900 : HOLD_MS
    const exitMs = reduceMotion ? 160 : EXIT_MS

    let exitTimer: number | undefined

    const holdTimer = window.setTimeout(() => {
      setExiting(true)
      exitTimer = window.setTimeout(() => router.replace(nextHref), exitMs)
    }, holdMs)

    return () => {
      window.clearTimeout(holdTimer)
      window.clearTimeout(exitTimer)
    }
  }, [router, nextHref])

  return (
    <main className={styles.root} data-exiting={exiting} aria-label="Kahan Hai? is opening">
      <div className={styles.stage}>
        <div className={styles.logoTile} aria-hidden>
          <Image
            src="/images/mascot-mark.webp"
            alt=""
            width={720}
            height={418}
            priority
            className={`${styles.logoImage} brand-fade`}
          />
        </div>

        <h1 className={styles.title}>Kahan Hai?</h1>

        <p className={styles.tagline}>
          <span className={styles.taglineLine}>Dhoondhna choro,</span>
          <span className={styles.taglineStrong}>KAHAN HAI SE POUCHO!</span>
        </p>

        <div className={styles.loader} aria-hidden />
        <span className="sr-only" role="status">
          Starting Kahan Hai?
        </span>
      </div>
    </main>
  )
}
