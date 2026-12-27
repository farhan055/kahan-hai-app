import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const BRAND_NAME = 'Kahan Hai?'
const BRAND_TAGLINE = 'Dhoondhna choro, Kahan Hai se poucho!'

type BrandLockupProps = {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'full' | 'mark'
  href?: string
  className?: string
  tagline?: boolean
  taglineClassName?: string
  markClassName?: string
  nameClassName?: string
}

const MARK_CLASSES: Record<NonNullable<BrandLockupProps['size']>, string> = {
  sm: 'size-10 rounded-xl',
  md: 'size-12 rounded-2xl',
  lg: 'size-14 rounded-2xl',
}

const NAME_CLASSES: Record<NonNullable<BrandLockupProps['size']>, string> = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-xl',
}

const TAGLINE_CLASSES: Record<NonNullable<BrandLockupProps['size']>, string> = {
  sm: 'text-[11px]',
  md: 'text-[11.5px]',
  lg: 'text-xs',
}

export function BrandLockup({
  size = 'md',
  variant = 'full',
  href,
  className,
  tagline = true,
  taglineClassName,
  markClassName,
  nameClassName,
}: BrandLockupProps) {
  const mark = (
    <span
      className={cn(
        'block shrink-0 overflow-hidden bg-white ring-1 ring-primary/10',
        MARK_CLASSES[size],
        markClassName,
      )}
    >
      <Image
        src="/images/logo-full.webp"
        alt={variant === 'mark' ? 'Kahan Hai?' : ''}
        width={1000}
        height={1000}
        priority
        className="size-full object-contain"
      />
    </span>
  )

  const content =
    variant === 'mark' ? (
      mark
    ) : (
      <>
        {mark}
        <span className="flex min-w-0 flex-col">
          <span
            dir="ltr"
            lang="en"
            className={cn(
              'font-extrabold leading-tight tracking-tight text-foreground',
              NAME_CLASSES[size],
              nameClassName,
            )}
          >
            {BRAND_NAME}
          </span>
          {tagline ? (
            <span
              className={cn(
                'mt-0.5 font-semibold leading-snug text-primary',
                TAGLINE_CLASSES[size],
                taglineClassName,
              )}
            >
              {BRAND_TAGLINE}
            </span>
          ) : null}
        </span>
      </>
    )

  const classes = cn('inline-flex items-center gap-2.5', className)

  if (href) {
    return (
      <Link
        href={href}
        aria-label={variant === 'mark' ? 'Kahan Hai? — Home' : undefined}
        className={cn(classes, 'rounded-xl transition-opacity hover:opacity-90')}
      >
        {content}
      </Link>
    )
  }

  return <div className={classes}>{content}</div>
}
