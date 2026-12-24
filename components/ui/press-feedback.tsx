'use client'

import { useEffect } from 'react'

const INTERACTIVE_SELECTOR = 'button, a[href], [role="button"], summary, label:has(input[type="file"])'
const PRESS_CLASS = 'kh-press-pop'
const PRESS_DURATION_MS = 260

function findPressTarget(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null
  try {
    return target.closest<HTMLElement>(INTERACTIVE_SELECTOR)
  } catch {
    return null
  }
}

function isPressable(element: HTMLElement): boolean {
  if (element.hasAttribute('data-no-press')) return false
  if (element.matches(':disabled, [aria-disabled="true"]')) return false
  return true
}

/**
 * Adds a short press animation to every clickable control so taps and clicks are visibly
 * acknowledged, including actions that navigate away immediately.
 */
export function PressFeedback() {
  useEffect(() => {
    let pressed: HTMLElement | null = null
    let resetTimer: number | undefined

    function clearPressed() {
      if (resetTimer !== undefined) {
        window.clearTimeout(resetTimer)
        resetTimer = undefined
      }
      if (pressed) {
        pressed.classList.remove(PRESS_CLASS)
        pressed = null
      }
    }

    function pop(element: HTMLElement) {
      clearPressed()
      element.classList.remove(PRESS_CLASS)
      // Restart the animation when the same control is pressed again quickly.
      void element.offsetWidth
      element.classList.add(PRESS_CLASS)
      pressed = element
      resetTimer = window.setTimeout(() => {
        element.classList.remove(PRESS_CLASS)
        if (pressed === element) pressed = null
        resetTimer = undefined
      }, PRESS_DURATION_MS)
    }

    function handlePointerDown(event: PointerEvent) {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      const target = findPressTarget(event.target)
      if (!target || !isPressable(target)) return
      pop(target)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.repeat) return
      if (event.key !== 'Enter' && event.key !== ' ') return
      const target = findPressTarget(event.target)
      if (!target || !isPressable(target)) return
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return
      pop(target)
    }

    // iOS Safari only applies :active styles to touch taps once a touchstart listener exists.
    function enableTouchActive() {}

    document.addEventListener('pointerdown', handlePointerDown, { passive: true })
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('touchstart', enableTouchActive, { passive: true })

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('touchstart', enableTouchActive)
      clearPressed()
    }
  }, [])

  return null
}
