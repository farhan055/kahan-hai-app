import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'

type BrandLockupProps = {
  className?: string
  showWordmark?: boolean
  href?: string
}

export function BrandLockup({ className, showWordmark = true, href }: BrandLockupProps) {
  const content = (
    <>
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-2xl bg-secondary ring-1 ring-primary/10 sm:size-11">
        <Image
          src="/images/mascot-square.webp"
          alt=""
          width={520}
          height={520}
          priority
          className="size-full object-cover"
        />
      </span>
      {showWordmark ? (
        <span className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl">Kahan Hai?</span>
      ) : null}
    </>
  )

  const classes = cn('inline-flex items-center gap-2.5', className)

  if (href) {
    return (
      <Link href={href} aria-label="Kahan Hai? — Home" className={classes}>
        {content}
      </Link>
    )
  }

  return <span className={classes}>{content}</span>
}
