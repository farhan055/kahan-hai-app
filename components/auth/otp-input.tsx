'use client'

import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

type OtpInputProps = {
  value: string
  length?: number
  disabled?: boolean
  invalid?: boolean
  autoFocus?: boolean
  label?: string
  onChange: (value: string) => void
  onComplete?: (value: string) => void
}

const DIGITS_ONLY = /\D/g

export function OtpInput({
  value,
  length = 6,
  disabled = false,
  invalid = false,
  autoFocus = false,
  label = 'Verification code',
  onChange,
  onComplete,
}: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([])

  // A rejected code clears the boxes; put the caret back in the first one so typing can continue.
  useEffect(() => {
    if (invalid && !disabled) refs.current[0]?.focus()
  }, [invalid, disabled])

  function focusBox(index: number) {
    const target = refs.current[Math.max(0, Math.min(length - 1, index))]
    target?.focus()
    target?.select()
  }

  function commit(next: string, focusIndex?: number) {
    const digits = next.replace(DIGITS_ONLY, '').slice(0, length)
    onChange(digits)
    if (focusIndex !== undefined) focusBox(focusIndex)
    if (digits.length === length) onComplete?.(digits)
  }

  function handleChange(index: number, raw: string) {
    const digits = raw.replace(DIGITS_ONLY, '')
    if (!digits) {
      const next = value[index] ? value.slice(0, index) + value.slice(index + 1) : value
      commit(next, index)
      return
    }

    // Multiple digits arrive from paste, SMS autofill or a mobile keyboard suggestion:
    // spread them across the boxes starting at the current one.
    if (digits.length > 1) {
      const start = digits.length >= length ? 0 : index
      const next = (value.slice(0, start) + digits).slice(0, length)
      commit(next, Math.min(next.length, length - 1))
      return
    }

    const next = (value.slice(0, index) + digits + value.slice(index + 1)).slice(0, length)
    commit(next, index < length - 1 ? index + 1 : index)
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace') {
      event.preventDefault()
      if (value[index]) {
        commit(value.slice(0, index) + value.slice(index + 1), index)
      } else if (index > 0) {
        commit(value.slice(0, index - 1) + value.slice(index), index - 1)
      }
      return
    }
    if (event.key === 'Delete') {
      event.preventDefault()
      commit(value.slice(0, index) + value.slice(index + 1), index)
      return
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusBox(index - 1)
      return
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusBox(index + 1)
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      focusBox(0)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      focusBox(length - 1)
    }
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    const digits = event.clipboardData.getData('text').replace(DIGITS_ONLY, '')
    if (!digits) return
    event.preventDefault()
    const start = digits.length >= length ? 0 : index
    const next = (value.slice(0, start) + digits).slice(0, length)
    commit(next, Math.min(next.length, length - 1))
  }

  return (
    <div role="group" aria-label={label} className="grid grid-cols-6 gap-2 sm:gap-3">
      {Array.from({ length }).map((_, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element
          }}
          value={value[index] ?? ''}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          autoCapitalize="off"
          spellCheck={false}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => handlePaste(index, event)}
          onFocus={(event) => event.target.select()}
          className={cn(
            'h-14 w-full min-w-0 rounded-2xl border border-border bg-card text-center font-mono text-2xl font-extrabold text-foreground shadow-soft outline-none transition-colors selection:bg-primary/20',
            'focus:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/15',
            'disabled:cursor-not-allowed disabled:opacity-60',
            'aria-invalid:border-destructive/70 aria-invalid:bg-destructive/5 aria-invalid:focus:border-destructive aria-invalid:focus-visible:ring-destructive/15',
          )}
        />
      ))}
    </div>
  )
}
